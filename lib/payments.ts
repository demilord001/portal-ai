import "server-only";
import { randomUUID } from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import { and, desc, eq, gte, sql as dsql } from "drizzle-orm";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import { PLAN_CREDITS } from "@/config/credits";
import { PLANS_DETAIL } from "@/config/plans";
import * as schema from "@/db/schema";
import { creditLedger, payments, userPlans, type Payment } from "@/db/schema";
import { getDb } from "@/db";
import { getBalance } from "@/lib/credits";
import { getDatabaseUrl, isPaymentsEnabled } from "@/lib/env";
import {
  initializePaystackTransaction,
  type VerifiedPaystackTransaction,
} from "@/lib/paystack";

export type PaidPlanId = "starter" | "pro";

export interface PaymentHistoryItem {
  id: string;
  reference: string;
  plan: PaidPlanId;
  planName: string;
  amountKobo: number;
  amountNgn: number;
  currency: string;
  status: "pending" | "success" | "failed" | "abandoned";
  createdAt: string;
  paidAt: string | null;
}

export type ApplyPaymentResult =
  | {
      ok: true;
      alreadyApplied: boolean;
      plan: PaidPlanId;
      userId: string;
      balance: number;
    }
  | {
      ok: false;
      reason: "not_found" | "unsuccessful" | "amount_mismatch" | "currency_mismatch";
      message: string;
    };

let cachedPoolUrl: string | null = null;
let cachedPool: Pool | null = null;
let cachedPoolDb: NeonDatabase<typeof schema> | null = null;

function getPoolDb(): NeonDatabase<typeof schema> {
  const url = getDatabaseUrl();
  if (!cachedPoolDb || cachedPoolUrl !== url) {
    cachedPoolUrl = url;
    cachedPool = new Pool({ connectionString: url });
    cachedPoolDb = drizzle({ client: cachedPool, schema });
  }
  return cachedPoolDb;
}

export function isPaidPlanId(value: unknown): value is PaidPlanId {
  return value === "starter" || value === "pro";
}

export function generatePaymentReference(): string {
  return `pp_${randomUUID().replace(/-/g, "")}`;
}

export async function countRecentCheckoutAttempts(
  userId: string,
  windowMinutes = 10
): Promise<number> {
  const db = getDb();
  const cutoff = new Date(Date.now() - windowMinutes * 60 * 1000);
  const [row] = await db
    .select({
      count: dsql<number>`COUNT(*)::int`,
    })
    .from(payments)
    .where(and(eq(payments.userId, userId), gte(payments.createdAt, cutoff)));

  return Number(row?.count ?? 0);
}

export async function createPendingPayment(
  userId: string,
  plan: PaidPlanId
): Promise<Payment> {
  const db = getDb();
  const planDetails = PLANS_DETAIL[plan];
  const amountKobo = planDetails.priceNgn * 100;
  const reference = generatePaymentReference();

  const [created] = await db
    .insert(payments)
    .values({
      userId,
      reference,
      plan,
      amountKobo,
      currency: "NGN",
      status: "pending",
    })
    .returning();

  if (!created) {
    throw new Error("Could not create pending payment record.");
  }

  return created;
}

export async function getPaymentByReference(
  reference: string
): Promise<Payment | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(payments)
    .where(eq(payments.reference, reference))
    .limit(1);

  return row ?? null;
}

export async function markPaymentTerminalStatus(
  reference: string,
  status: "failed" | "abandoned"
): Promise<void> {
  const db = getDb();
  await db
    .update(payments)
    .set({ status })
    .where(and(eq(payments.reference, reference), eq(payments.status, "pending")));
}

/**
 * Atomically applies a verified successful Paystack payment inside an
 * interactive PostgreSQL transaction (using drizzle-orm/neon-serverless Pool).
 * Idempotent: if already applied, changes nothing and returns ok: true.
 */
export async function applySuccessfulPayment(
  reference: string,
  verifiedTx: VerifiedPaystackTransaction
): Promise<ApplyPaymentResult> {
  if (verifiedTx.status !== "success") {
    return {
      ok: false,
      reason: "unsuccessful",
      message: "Payment was not successful.",
    };
  }

  const poolDb = getPoolDb();

  const txResult = await poolDb.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payments)
      .where(eq(payments.reference, reference))
      .for("update");

    if (!payment) {
      return {
        ok: false as const,
        reason: "not_found" as const,
        message: "Payment record not found.",
      };
    }

    if (verifiedTx.currency.toUpperCase() !== payment.currency.toUpperCase()) {
      return {
        ok: false as const,
        reason: "currency_mismatch" as const,
        message: "Payment currency does not match.",
      };
    }

    if (verifiedTx.amountKobo !== payment.amountKobo) {
      return {
        ok: false as const,
        reason: "amount_mismatch" as const,
        message: "Payment amount does not match.",
      };
    }

    const parsedPaidAt = verifiedTx.paidAt ? new Date(verifiedTx.paidAt) : null;
    const paidAt =
      parsedPaidAt && !Number.isNaN(parsedPaidAt.getTime())
        ? parsedPaidAt
        : new Date();

    // Guarded update: only the first caller transitions pending -> success.
    const [updatedPayment] = await tx
      .update(payments)
      .set({
        status: "success",
        paystackId: verifiedTx.id || payment.paystackId,
        paidAt,
      })
      .where(and(eq(payments.id, payment.id), eq(payments.status, "pending")))
      .returning({ id: payments.id });

    if (!updatedPayment) {
      return {
        ok: true as const,
        alreadyApplied: true,
        plan: payment.plan,
        userId: payment.userId,
      };
    }

    // Lock the user row so concurrent credit operations serialize cleanly.
    await tx.execute(
      dsql`SELECT id FROM users WHERE id = ${payment.userId}::uuid FOR UPDATE`
    );

    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    await tx
      .update(userPlans)
      .set({
        plan: payment.plan,
        periodStart: now,
        periodEnd,
        updatedAt: now,
      })
      .where(eq(userPlans.userId, payment.userId));

    const planCredits = PLAN_CREDITS[payment.plan];

    await tx
      .insert(creditLedger)
      .values({
        userId: payment.userId,
        delta: planCredits.monthlyBaseCredits,
        reason: "purchase",
        referenceId: payment.reference,
      })
      .onConflictDoNothing();

    if (planCredits.monthlyBonusCredits > 0) {
      await tx
        .insert(creditLedger)
        .values({
          userId: payment.userId,
          delta: planCredits.monthlyBonusCredits,
          reason: "promo_bonus",
          referenceId: payment.reference,
        })
        .onConflictDoNothing();
    }

    return {
      ok: true as const,
      alreadyApplied: false,
      plan: payment.plan,
      userId: payment.userId,
    };
  });

  if (!txResult.ok) {
    return txResult;
  }

  const balance = await getBalance(txResult.userId);
  return {
    ...txResult,
    balance,
  };
}

export async function getUserPaymentHistory(
  userId: string,
  limit = 20
): Promise<PaymentHistoryItem[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(payments)
    .where(eq(payments.userId, userId))
    .orderBy(desc(payments.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    reference: row.reference,
    plan: row.plan,
    planName: PLANS_DETAIL[row.plan].name,
    amountKobo: row.amountKobo,
    amountNgn: Math.round(row.amountKobo / 100),
    currency: row.currency,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
  }));
}

export interface StartCheckoutResult {
  status: 200 | 400 | 403 | 429 | 502;
  body: { authorization_url: string } | { error: string };
}

/**
 * Starts a Paystack hosted checkout for a signed-in user.
 * Enforces PAYMENTS_ENABLED, plan validation, and the 5-per-10-min rate limit.
 */
export async function startBillingCheckout(input: {
  userId: string;
  email: string;
  plan: unknown;
  appOrigin: string;
}): Promise<StartCheckoutResult> {
  if (!isPaymentsEnabled()) {
    return {
      status: 403,
      body: { error: "Paid plans are not open yet." },
    };
  }

  if (!isPaidPlanId(input.plan)) {
    return {
      status: 400,
      body: { error: "Please choose Starter or Pro." },
    };
  }

  const recentAttempts = await countRecentCheckoutAttempts(input.userId, 10);
  if (recentAttempts >= 5) {
    return {
      status: 429,
      body: {
        error:
          "Too many checkout attempts. Please wait a few minutes and try again.",
      },
    };
  }

  const payment = await createPendingPayment(input.userId, input.plan);
  const callbackUrl = `${input.appOrigin.replace(/\/+$/, "")}/billing/callback`;

  try {
    const initialized = await initializePaystackTransaction({
      email: input.email,
      amountKobo: payment.amountKobo,
      reference: payment.reference,
      callbackUrl,
    });

    return {
      status: 200,
      body: { authorization_url: initialized.authorizationUrl },
    };
  } catch (paystackError) {
    await markPaymentTerminalStatus(payment.reference, "failed").catch(
      () => undefined
    );
    console.error("[billing/checkout] Paystack initialization error", {
      plan: input.plan,
      reference: payment.reference,
      message:
        paystackError instanceof Error
          ? paystackError.message
          : "Unknown error",
    });
    return {
      status: 502,
      body: {
        error: "We could not start checkout right now. Please try again.",
      },
    };
  }
}
