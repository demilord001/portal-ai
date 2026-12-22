import "server-only";
import { createHash } from "node:crypto";
import { desc, eq, sql as dsql } from "drizzle-orm";
import {
  appCounters,
  assets,
  creditLedger,
  getDb,
  getPoolDb,
  payments,
  userPlans,
  users,
} from "@/db";
import { deleteStoredFiles } from "@/lib/storage";

export const EXPORT_RATE_LIMIT_PER_HOUR = 5;

export interface ExportRateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
}

export interface AccountDbExport {
  user: {
    id: string;
    email: string;
    createdAt: string;
  } | null;
  plan: {
    plan: string;
    periodStart: string;
    periodEnd: string | null;
    updatedAt: string;
  } | null;
  creditLedger: Array<{
    id: string;
    delta: number;
    reason: string;
    assistant: string | null;
    tool: string | null;
    referenceId: string | null;
    createdAt: string;
  }>;
  payments: Array<{
    id: string;
    reference: string;
    plan: string;
    amountKobo: number;
    currency: string;
    status: string;
    createdAt: string;
    paidAt: string | null;
  }>;
}

function getExportRateLimitKey(clerkUserId: string, now = new Date()): string {
  const hourKey = now.toISOString().slice(0, 13); // YYYY-MM-DDTHH (UTC)
  const userHash = createHash("sha256")
    .update(clerkUserId)
    .digest("hex")
    .slice(0, 16);
  return `export_rl:${hourKey}:${userHash}`;
}

/**
 * Atomically increments and checks the per-user hourly data export counter.
 * Stores only a truncated SHA-256 hash of the user ID.
 */
export async function checkAndIncrementExportRateLimit(
  clerkUserId: string
): Promise<ExportRateLimitResult> {
  const db = getDb();
  const key = getExportRateLimitKey(clerkUserId);

  const [row] = await db
    .insert(appCounters)
    .values({ key, value: 1 })
    .onConflictDoUpdate({
      target: appCounters.key,
      set: {
        value: dsql`${appCounters.value} + 1`,
      },
    })
    .returning({ value: appCounters.value });

  const count = Number(row?.value ?? 1);
  return {
    allowed: count <= EXPORT_RATE_LIMIT_PER_HOUR,
    count,
    limit: EXPORT_RATE_LIMIT_PER_HOUR,
  };
}

/**
 * Reads all database records scoped to a single Portal user ID.
 */
export async function getUserAccountExportFromDb(
  dbUserId: string
): Promise<AccountDbExport> {
  const db = getDb();

  const [userRow] = await db
    .select({
      id: users.id,
      email: users.email,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, dbUserId))
    .limit(1);

  if (!userRow) {
    return {
      user: null,
      plan: null,
      creditLedger: [],
      payments: [],
    };
  }

  const [[planRow], ledgerRows, paymentRows] = await Promise.all([
    db
      .select({
        plan: userPlans.plan,
        periodStart: userPlans.periodStart,
        periodEnd: userPlans.periodEnd,
        updatedAt: userPlans.updatedAt,
      })
      .from(userPlans)
      .where(eq(userPlans.userId, dbUserId))
      .limit(1),
    db
      .select({
        id: creditLedger.id,
        delta: creditLedger.delta,
        reason: creditLedger.reason,
        assistant: creditLedger.assistant,
        tool: creditLedger.tool,
        referenceId: creditLedger.referenceId,
        createdAt: creditLedger.createdAt,
      })
      .from(creditLedger)
      .where(eq(creditLedger.userId, dbUserId))
      .orderBy(desc(creditLedger.createdAt)),
    db
      .select({
        id: payments.id,
        reference: payments.reference,
        plan: payments.plan,
        amountKobo: payments.amountKobo,
        currency: payments.currency,
        status: payments.status,
        createdAt: payments.createdAt,
        paidAt: payments.paidAt,
      })
      .from(payments)
      .where(eq(payments.userId, dbUserId))
      .orderBy(desc(payments.createdAt)),
  ]);

  return {
    user: {
      id: userRow.id,
      email: userRow.email,
      createdAt: userRow.createdAt.toISOString(),
    },
    plan: planRow
      ? {
          plan: planRow.plan,
          periodStart: planRow.periodStart.toISOString(),
          periodEnd: planRow.periodEnd ? planRow.periodEnd.toISOString() : null,
          updatedAt: planRow.updatedAt.toISOString(),
        }
      : null,
    creditLedger: ledgerRows.map((row) => ({
      id: row.id,
      delta: row.delta,
      reason: row.reason,
      assistant: row.assistant,
      tool: row.tool,
      referenceId: row.referenceId,
      createdAt: row.createdAt.toISOString(),
    })),
    payments: paymentRows.map((row) => ({
      id: row.id,
      reference: row.reference,
      plan: row.plan,
      amountKobo: row.amountKobo,
      currency: row.currency,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    })),
  };
}

/**
 * Deletes the user's Portal database row inside a single transaction,
 * then removes any stored asset files.
 * Foreign-key cascades remove user_plans, credit_ledger, echo_taste,
 * payments, conversations, messages, and assets.
 */
export async function deleteUserDataByClerkId(
  clerkUserId: string
): Promise<{ deletedCount: number; deletedAssets: number }> {
  const poolDb = getPoolDb();
  const result = await poolDb.transaction(async (tx) => {
    const [userRow] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.clerkUserId, clerkUserId))
      .limit(1);

    if (!userRow) {
      return { deletedCount: 0, assetTargets: [] as string[] };
    }

    const userAssets = await tx
      .select({ url: assets.url, storageKey: assets.storageKey })
      .from(assets)
      .where(eq(assets.userId, userRow.id));

    const deleted = await tx
      .delete(users)
      .where(eq(users.id, userRow.id))
      .returning({ id: users.id });

    return {
      deletedCount: deleted.length,
      assetTargets: userAssets.map((a) => a.url || a.storageKey).filter(Boolean),
    };
  });

  if (result.assetTargets.length > 0) {
    await deleteStoredFiles(result.assetTargets);
  }

  return {
    deletedCount: result.deletedCount,
    deletedAssets: result.assetTargets.length,
  };
}
