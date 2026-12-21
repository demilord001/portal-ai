import "server-only";
import { eq, sql as dsql } from "drizzle-orm";
import {
  CREDITS_TIMEZONE,
  ECHO_TASTE_CONFIG,
  PLAN_CREDITS,
  getGlobalEchoTasteCounterKey,
  getLagosMonthBounds,
  getLagosMonthKey,
  getMonthlyBonusReferenceId,
  getMonthlyGrantReferenceId,
  getRefundReferenceId,
  type EchoTasteKind,
  type PlanId,
} from "@/config/credits";
import {
  appCounters,
  creditLedger,
  echoTaste,
  getDb,
  getSql,
  userPlans,
} from "@/db";

export interface EnsuredUser {
  id: string;
  clerkUserId: string;
  email: string;
  createdAt: Date;
}

export interface GrantMonthlyCreditsResult {
  monthKey: string;
  plan: PlanId;
  granted: boolean;
  baseGranted: number;
  bonusGranted: number;
  balance: number;
}

export type ChargeCreditsResult =
  | {
      ok: true;
      balance: number;
      alreadyCharged: boolean;
    }
  | {
      ok: false;
      reason: "insufficient";
      balance: number;
    };

export interface RefundCreditsResult {
  ok: boolean;
  refunded: boolean;
  amount: number;
  balance: number;
  reason?: "already_refunded" | "charge_not_found";
}

export type ConsumeEchoTasteResult =
  | {
      ok: true;
      usedTaste: false;
      reason: "pro_plan";
    }
  | {
      ok: true;
      usedTaste: true;
      kind: EchoTasteKind;
      monthKey: string;
      userRemaining: number;
    }
  | {
      ok: false;
      kind: EchoTasteKind;
      reason: "global_cap" | "user_limit";
      message: string;
    };

export interface CreditsSummary {
  plan: PlanId;
  planName: string;
  priceLabel: string;
  balance: number;
  monthlyBaseCredits: number;
  monthlyBonusCredits: number;
  monthlyTotalCredits: number;
  monthKey: string;
  timezone: typeof CREDITS_TIMEZONE;
  grant: {
    referenceId: string;
    baseGranted: number;
    bonusGranted: number;
    totalGranted: number;
    periodStart: string;
    periodEnd: string | null;
  };
  echoTaste: {
    isProUnlocked: boolean;
    monthKey: string;
    voice: {
      used: number;
      limit: number;
      remaining: number;
      maxSeconds: number;
      globalPaused: boolean;
    };
    video: {
      used: boolean;
      lifetimeLimit: number;
      remaining: number;
      maxSeconds: number;
      watermark: boolean;
      globalPaused: boolean;
    };
    pausedMessage: string | null;
  };
}

type QueryRow = Record<string, unknown>;

function toInt(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.trunc(parsed);
  }
  return fallback;
}

function toPlanId(value: unknown): PlanId {
  if (value === "starter" || value === "pro" || value === "free") {
    return value;
  }
  return "free";
}

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  return new Date(String(value));
}

/**
 * Upserts the Portal user row and guarantees a default free user_plans row exists.
 * Never downgrades an existing paid plan.
 */
export async function ensureUser(
  clerkUserId: string,
  email: string
): Promise<EnsuredUser> {
  const normalizedClerkId = clerkUserId.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedClerkId) {
    throw new Error("clerkUserId is required.");
  }
  if (!normalizedEmail) {
    throw new Error("email is required.");
  }

  const sql = getSql();
  const { periodStart } = getLagosMonthBounds(getLagosMonthKey());

  const [upsertedUser] = (await sql`
    INSERT INTO users (clerk_user_id, email)
    VALUES (${normalizedClerkId}, ${normalizedEmail})
    ON CONFLICT (clerk_user_id)
    DO UPDATE SET email = EXCLUDED.email
    RETURNING id, clerk_user_id, email, created_at
  `) as QueryRow[];

  if (!upsertedUser || typeof upsertedUser.id !== "string") {
    throw new Error("Failed to upsert user record.");
  }

  const userId = upsertedUser.id;

  await sql`
    INSERT INTO user_plans (user_id, plan, period_start, period_end)
    VALUES (${userId}::uuid, 'free'::plan, ${periodStart.toISOString()}::timestamptz, NULL)
    ON CONFLICT (user_id) DO NOTHING
  `;

  return {
    id: userId,
    clerkUserId: String(upsertedUser.clerk_user_id),
    email: String(upsertedUser.email),
    createdAt: toDate(upsertedUser.created_at),
  };
}

/**
 * Computes the user's current credit balance directly from the ledger.
 */
export async function getBalance(userId: string): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({
      balance: dsql<number>`COALESCE(SUM(${creditLedger.delta}), 0)::int`,
    })
    .from(creditLedger)
    .where(eq(creditLedger.userId, userId));

  return toInt(row?.balance, 0);
}

/**
 * Idempotently grants monthly base credits (and promo bonus credits for Starter/Pro)
 * for the current Africa/Lagos calendar month.
 */
export async function grantMonthlyCredits(
  userId: string,
  now: Date = new Date()
): Promise<GrantMonthlyCreditsResult> {
  const sql = getSql();
  const monthKey = getLagosMonthKey(now);
  const { periodStart, periodEnd } = getLagosMonthBounds(monthKey);
  const grantRef = getMonthlyGrantReferenceId(monthKey);
  const bonusRef = getMonthlyBonusReferenceId(monthKey);

  const [
    ,
    planRows,
    grantInsertRows,
    bonusInsertRows,
    balanceRows,
  ] = (await sql.transaction(
    [
      // Lock the user row so concurrent lazy grants serialize cleanly.
      sql`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`,

      sql`SELECT plan FROM user_plans WHERE user_id = ${userId}::uuid`,

      // Base monthly grant (idempotent via partial unique index).
      sql`
        INSERT INTO credit_ledger (user_id, delta, reason, reference_id)
        SELECT
          up.user_id,
          CASE up.plan
            WHEN 'free'::plan THEN ${PLAN_CREDITS.free.monthlyBaseCredits}::int
            WHEN 'starter'::plan THEN ${PLAN_CREDITS.starter.monthlyBaseCredits}::int
            WHEN 'pro'::plan THEN ${PLAN_CREDITS.pro.monthlyBaseCredits}::int
          END,
          'monthly_grant'::credit_reason,
          ${grantRef}
        FROM user_plans up
        WHERE up.user_id = ${userId}::uuid
        ON CONFLICT (user_id, reason, reference_id) WHERE reference_id IS NOT NULL
        DO NOTHING
        RETURNING delta
      `,

      // Promo bonus grant (Starter & Pro only; idempotent via partial unique index).
      sql`
        INSERT INTO credit_ledger (user_id, delta, reason, reference_id)
        SELECT
          up.user_id,
          CASE up.plan
            WHEN 'starter'::plan THEN ${PLAN_CREDITS.starter.monthlyBonusCredits}::int
            WHEN 'pro'::plan THEN ${PLAN_CREDITS.pro.monthlyBonusCredits}::int
            ELSE 0::int
          END,
          'promo_bonus'::credit_reason,
          ${bonusRef}
        FROM user_plans up
        WHERE up.user_id = ${userId}::uuid
          AND CASE up.plan
            WHEN 'starter'::plan THEN ${PLAN_CREDITS.starter.monthlyBonusCredits}::int
            WHEN 'pro'::plan THEN ${PLAN_CREDITS.pro.monthlyBonusCredits}::int
            ELSE 0::int
          END > 0
          AND NOT EXISTS (
            SELECT 1
            FROM credit_ledger existing_purchase
            WHERE existing_purchase.user_id = up.user_id
              AND existing_purchase.reason = 'purchase'::credit_reason
              AND existing_purchase.created_at >= ${periodStart.toISOString()}::timestamptz
          )
        ON CONFLICT (user_id, reason, reference_id) WHERE reference_id IS NOT NULL
        DO NOTHING
        RETURNING delta
      `,

      sql`
        SELECT COALESCE(SUM(delta), 0)::int AS balance
        FROM credit_ledger
        WHERE user_id = ${userId}::uuid
      `,
    ],
    { isolationLevel: "ReadCommitted" }
  )) as QueryRow[][];

  const plan = toPlanId(planRows[0]?.plan);
  const baseGranted = toInt(grantInsertRows[0]?.delta, 0);
  const bonusGranted = toInt(bonusInsertRows[0]?.delta, 0);
  const balance = toInt(balanceRows[0]?.balance, 0);

  if (baseGranted > 0) {
    // Keep period metadata aligned for free plans without overwriting paid 30-day expiry.
    await sql`
      UPDATE user_plans
      SET
        period_start = ${periodStart.toISOString()}::timestamptz,
        period_end = CASE WHEN plan = 'free'::plan THEN NULL ELSE COALESCE(period_end, ${periodEnd.toISOString()}::timestamptz) END,
        updated_at = NOW()
      WHERE user_id = ${userId}::uuid
    `;
  }

  return {
    monthKey,
    plan,
    granted: baseGranted > 0 || bonusGranted > 0,
    baseGranted,
    bonusGranted,
    balance,
  };
}

/**
 * Atomically charges credits for a user.
 * Locks the user row in a ReadCommitted transaction so concurrent requests serialize
 * and can never drive the ledger balance below zero.
 */
export async function chargeCredits(
  userId: string,
  amount: number,
  options: {
    assistant?: string | null;
    tool?: string | null;
    referenceId?: string | null;
  } = {}
): Promise<ChargeCreditsResult> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Charge amount must be a positive integer.");
  }

  const assistant = options.assistant?.trim() || null;
  const tool = options.tool?.trim() || null;
  const referenceId = options.referenceId?.trim() || null;
  const sql = getSql();

  const [, insertRows, existingRefRows, balanceRows] = (await sql.transaction(
    [
      // Serialize concurrent charges for the same user.
      sql`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`,

      // Single atomic INSERT guarded by current ledger sum >= amount.
      sql`
        INSERT INTO credit_ledger (user_id, delta, reason, assistant, tool, reference_id)
        SELECT
          ${userId}::uuid,
          ${-amount}::int,
          'usage_charge'::credit_reason,
          ${assistant},
          ${tool},
          ${referenceId}
        WHERE EXISTS (SELECT 1 FROM users WHERE id = ${userId}::uuid)
          AND (
            SELECT COALESCE(SUM(delta), 0)::int
            FROM credit_ledger
            WHERE user_id = ${userId}::uuid
          ) >= ${amount}::int
        ON CONFLICT (user_id, reason, reference_id) WHERE reference_id IS NOT NULL
        DO NOTHING
        RETURNING id, delta
      `,

      // Check idempotency when a referenceId was supplied.
      referenceId
        ? sql`
            SELECT id
            FROM credit_ledger
            WHERE user_id = ${userId}::uuid
              AND reason = 'usage_charge'::credit_reason
              AND reference_id = ${referenceId}
            LIMIT 1
          `
        : sql`SELECT NULL::uuid AS id WHERE FALSE`,

      sql`
        SELECT COALESCE(SUM(delta), 0)::int AS balance
        FROM credit_ledger
        WHERE user_id = ${userId}::uuid
      `,
    ],
    { isolationLevel: "ReadCommitted" }
  )) as QueryRow[][];

  const balance = toInt(balanceRows[0]?.balance, 0);

  if (insertRows.length > 0) {
    return { ok: true, balance, alreadyCharged: false };
  }

  if (referenceId && existingRefRows.length > 0) {
    return { ok: true, balance, alreadyCharged: true };
  }

  return { ok: false, reason: "insufficient", balance };
}

/**
 * Refunds a previously charged operation by its referenceId, once only.
 * Failed generations never cost credits.
 */
export async function refundCredits(
  userId: string,
  referenceId: string
): Promise<RefundCreditsResult> {
  const cleanRef = referenceId.trim();
  if (!cleanRef) {
    throw new Error("referenceId is required to refund credits.");
  }

  const refundRef = getRefundReferenceId(cleanRef);
  const sql = getSql();

  const [, insertRows, chargeRows, balanceRows] = (await sql.transaction(
    [
      sql`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`,

      sql`
        INSERT INTO credit_ledger (user_id, delta, reason, assistant, tool, reference_id)
        SELECT
          cl.user_id,
          ABS(cl.delta)::int,
          'refund'::credit_reason,
          cl.assistant,
          cl.tool,
          ${refundRef}
        FROM credit_ledger cl
        WHERE cl.user_id = ${userId}::uuid
          AND cl.reason = 'usage_charge'::credit_reason
          AND cl.reference_id = ${cleanRef}
          AND cl.delta < 0
        ON CONFLICT (user_id, reason, reference_id) WHERE reference_id IS NOT NULL
        DO NOTHING
        RETURNING id, delta
      `,

      sql`
        SELECT id
        FROM credit_ledger
        WHERE user_id = ${userId}::uuid
          AND reason = 'usage_charge'::credit_reason
          AND reference_id = ${cleanRef}
          AND delta < 0
        LIMIT 1
      `,

      sql`
        SELECT COALESCE(SUM(delta), 0)::int AS balance
        FROM credit_ledger
        WHERE user_id = ${userId}::uuid
      `,
    ],
    { isolationLevel: "ReadCommitted" }
  )) as QueryRow[][];

  const balance = toInt(balanceRows[0]?.balance, 0);

  if (insertRows.length > 0) {
    return {
      ok: true,
      refunded: true,
      amount: toInt(insertRows[0]?.delta, 0),
      balance,
    };
  }

  if (chargeRows.length === 0) {
    return {
      ok: false,
      refunded: false,
      amount: 0,
      balance,
      reason: "charge_not_found",
    };
  }

  return {
    ok: true,
    refunded: false,
    amount: 0,
    balance,
    reason: "already_refunded",
  };
}

/**
 * Atomically consumes one unit of the free Echo taste (voice or video).
 * Checks both per-user quota and the global monthly cap in app_counters.
 * Pro users bypass the taste completely.
 */
export async function consumeEchoTaste(
  userId: string,
  kind: EchoTasteKind,
  now: Date = new Date()
): Promise<ConsumeEchoTasteResult> {
  const sql = getSql();
  const monthKey = getLagosMonthKey(now);
  const globalKey = getGlobalEchoTasteCounterKey(kind, monthKey);
  const globalCap =
    kind === "voice"
      ? ECHO_TASTE_CONFIG.globalMonthlyVoiceCap
      : ECHO_TASTE_CONFIG.globalMonthlyVideoCap;

  const [
    ,
    ,
    ,
    ,
    ,
    consumeRows,
    planRows,
    tasteRows,
    counterRows,
  ] = (await sql.transaction(
    [
      // Lock order: users row first, then app_counters row (prevents deadlocks).
      sql`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`,

      sql`
        INSERT INTO echo_taste (user_id, voice_month, voice_used, video_used)
        VALUES (${userId}::uuid, ${monthKey}, 0, FALSE)
        ON CONFLICT (user_id) DO NOTHING
      `,

      // Roll voice counter over cleanly when entering a new Africa/Lagos month.
      sql`
        UPDATE echo_taste
        SET voice_month = ${monthKey}, voice_used = 0
        WHERE user_id = ${userId}::uuid
          AND voice_month <> ${monthKey}
      `,

      sql`
        INSERT INTO app_counters (key, value)
        VALUES (${globalKey}, 0)
        ON CONFLICT (key) DO NOTHING
      `,

      sql`SELECT key, value FROM app_counters WHERE key = ${globalKey} FOR UPDATE`,

      kind === "voice"
        ? sql`
            WITH eligible AS (
              SELECT et.user_id
              FROM echo_taste et
              JOIN user_plans up ON up.user_id = et.user_id
              JOIN app_counters ac ON ac.key = ${globalKey}
              WHERE et.user_id = ${userId}::uuid
                AND up.plan <> 'pro'::plan
                AND et.voice_month = ${monthKey}
                AND et.voice_used < ${ECHO_TASTE_CONFIG.voiceMonthlyLimit}::int
                AND ac.value < ${globalCap}::int
            ),
            updated_user AS (
              UPDATE echo_taste et
              SET voice_used = et.voice_used + 1
              FROM eligible
              WHERE et.user_id = eligible.user_id
              RETURNING et.voice_used
            )
            UPDATE app_counters ac
            SET value = ac.value + 1
            FROM updated_user
            WHERE ac.key = ${globalKey}
            RETURNING updated_user.voice_used AS user_used, ac.value AS global_used
          `
        : sql`
            WITH eligible AS (
              SELECT et.user_id
              FROM echo_taste et
              JOIN user_plans up ON up.user_id = et.user_id
              JOIN app_counters ac ON ac.key = ${globalKey}
              WHERE et.user_id = ${userId}::uuid
                AND up.plan <> 'pro'::plan
                AND et.video_used = FALSE
                AND ac.value < ${globalCap}::int
            ),
            updated_user AS (
              UPDATE echo_taste et
              SET video_used = TRUE
              FROM eligible
              WHERE et.user_id = eligible.user_id
              RETURNING et.video_used
            )
            UPDATE app_counters ac
            SET value = ac.value + 1
            FROM updated_user
            WHERE ac.key = ${globalKey}
            RETURNING 1::int AS user_used, ac.value AS global_used
          `,

      sql`SELECT plan FROM user_plans WHERE user_id = ${userId}::uuid`,

      sql`SELECT voice_month, voice_used, video_used FROM echo_taste WHERE user_id = ${userId}::uuid`,

      sql`SELECT value FROM app_counters WHERE key = ${globalKey}`,
    ],
    { isolationLevel: "ReadCommitted" }
  )) as QueryRow[][];

  const plan = toPlanId(planRows[0]?.plan);
  if (plan === "pro") {
    return { ok: true, usedTaste: false, reason: "pro_plan" };
  }

  if (consumeRows.length > 0) {
    const userUsed = toInt(consumeRows[0]?.user_used, 0);
    const userRemaining =
      kind === "voice"
        ? Math.max(0, ECHO_TASTE_CONFIG.voiceMonthlyLimit - userUsed)
        : 0;

    return {
      ok: true,
      usedTaste: true,
      kind,
      monthKey,
      userRemaining,
    };
  }

  const globalUsed = toInt(counterRows[0]?.value, 0);
  if (globalUsed >= globalCap) {
    return {
      ok: false,
      kind,
      reason: "global_cap",
      message: ECHO_TASTE_CONFIG.pausedMessage,
    };
  }

  const voiceUsed = toInt(tasteRows[0]?.voice_used, 0);
  const message =
    kind === "voice"
      ? `You have used all ${ECHO_TASTE_CONFIG.voiceMonthlyLimit} free voiceover samples for this month (${voiceUsed}/${ECHO_TASTE_CONFIG.voiceMonthlyLimit}).`
      : "You have already used your free watermarked video sample.";

  return {
    ok: false,
    kind,
    reason: "user_limit",
    message,
  };
}

/**
 * Lazily downgrades an expired paid plan back to Free without deleting
 * any credits that were already granted or any user work.
 */
export async function expirePlanIfNeeded(
  userId: string,
  now: Date = new Date()
): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE user_plans
    SET
      plan = 'free'::plan,
      period_end = NULL,
      updated_at = NOW()
    WHERE user_id = ${userId}::uuid
      AND plan <> 'free'::plan
      AND period_end IS NOT NULL
      AND period_end <= ${now.toISOString()}::timestamptz
    RETURNING user_id
  `) as QueryRow[];

  return rows.length > 0;
}

/**
 * Loads the complete credits summary for a user, lazily expiring any ended
 * paid plan first and issuing the current Africa/Lagos monthly grant if needed.
 */
export async function getCreditsSummary(
  userId: string,
  now: Date = new Date()
): Promise<CreditsSummary> {
  await expirePlanIfNeeded(userId, now);
  const grantResult = await grantMonthlyCredits(userId, now);
  const { monthKey } = grantResult;
  const grantRef = getMonthlyGrantReferenceId(monthKey);
  const bonusRef = getMonthlyBonusReferenceId(monthKey);
  const voiceCounterKey = getGlobalEchoTasteCounterKey("voice", monthKey);
  const videoCounterKey = getGlobalEchoTasteCounterKey("video", monthKey);

  const db = getDb();
  const sql = getSql();

  const [planRows, grantRows, tasteRows, voiceCounterRows, videoCounterRows] =
    await Promise.all([
      db
        .select({
          plan: userPlans.plan,
          periodStart: userPlans.periodStart,
          periodEnd: userPlans.periodEnd,
        })
        .from(userPlans)
        .where(eq(userPlans.userId, userId))
        .limit(1),
      sql`
        SELECT reason, delta
        FROM credit_ledger
        WHERE user_id = ${userId}::uuid
          AND (
            (reason = 'monthly_grant'::credit_reason AND reference_id = ${grantRef})
            OR (reason = 'promo_bonus'::credit_reason AND reference_id = ${bonusRef})
          )
      ` as Promise<QueryRow[]>,
      db
        .select({
          voiceMonth: echoTaste.voiceMonth,
          voiceUsed: echoTaste.voiceUsed,
          videoUsed: echoTaste.videoUsed,
        })
        .from(echoTaste)
        .where(eq(echoTaste.userId, userId))
        .limit(1),
      db
        .select({ value: appCounters.value })
        .from(appCounters)
        .where(eq(appCounters.key, voiceCounterKey))
        .limit(1),
      db
        .select({ value: appCounters.value })
        .from(appCounters)
        .where(eq(appCounters.key, videoCounterKey))
        .limit(1),
    ]);

  const planRow = planRows[0];
  const plan = toPlanId(planRow?.plan ?? grantResult.plan);
  const planConfig = PLAN_CREDITS[plan];

  let baseGranted = 0;
  let bonusGranted = 0;
  for (const row of grantRows) {
    if (row.reason === "monthly_grant") {
      baseGranted = toInt(row.delta, 0);
    } else if (row.reason === "promo_bonus") {
      bonusGranted = toInt(row.delta, 0);
    }
  }

  const tasteRow = tasteRows[0];
  const voiceUsed =
    tasteRow && tasteRow.voiceMonth === monthKey ? tasteRow.voiceUsed : 0;
  const videoUsed = Boolean(tasteRow?.videoUsed);

  const globalVoiceUsed = voiceCounterRows[0]?.value ?? 0;
  const globalVideoUsed = videoCounterRows[0]?.value ?? 0;
  const voiceGlobalPaused =
    plan !== "pro" && globalVoiceUsed >= ECHO_TASTE_CONFIG.globalMonthlyVoiceCap;
  const videoGlobalPaused =
    plan !== "pro" && globalVideoUsed >= ECHO_TASTE_CONFIG.globalMonthlyVideoCap;

  return {
    plan,
    planName: planConfig.name,
    priceLabel: planConfig.priceLabel,
    balance: grantResult.balance,
    monthlyBaseCredits: planConfig.monthlyBaseCredits,
    monthlyBonusCredits: planConfig.monthlyBonusCredits,
    monthlyTotalCredits: planConfig.monthlyTotalCredits,
    monthKey,
    timezone: CREDITS_TIMEZONE,
    grant: {
      referenceId: grantRef,
      baseGranted,
      bonusGranted,
      totalGranted: baseGranted + bonusGranted,
      periodStart: planRow?.periodStart
        ? planRow.periodStart.toISOString()
        : getLagosMonthBounds(monthKey).periodStart.toISOString(),
      periodEnd: planRow?.periodEnd ? planRow.periodEnd.toISOString() : null,
    },
    echoTaste: {
      isProUnlocked: plan === "pro",
      monthKey,
      voice: {
        used: voiceUsed,
        limit: ECHO_TASTE_CONFIG.voiceMonthlyLimit,
        remaining: Math.max(0, ECHO_TASTE_CONFIG.voiceMonthlyLimit - voiceUsed),
        maxSeconds: ECHO_TASTE_CONFIG.voiceMaxSeconds,
        globalPaused: voiceGlobalPaused,
      },
      video: {
        used: videoUsed,
        lifetimeLimit: ECHO_TASTE_CONFIG.videoLifetimeLimit,
        remaining: videoUsed ? 0 : ECHO_TASTE_CONFIG.videoLifetimeLimit,
        maxSeconds: ECHO_TASTE_CONFIG.videoMaxSeconds,
        watermark: ECHO_TASTE_CONFIG.videoWatermark,
        globalPaused: videoGlobalPaused,
      },
      pausedMessage:
        voiceGlobalPaused || videoGlobalPaused
          ? ECHO_TASTE_CONFIG.pausedMessage
          : null,
    },
  };
}
