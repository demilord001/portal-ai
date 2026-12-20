import assert from "node:assert/strict";
import { and, eq, sql as dsql } from "drizzle-orm";
import { PLAN_CREDITS } from "@/config/credits";
import { creditLedger, getDb, users } from "@/db";
import { ensureUser, getBalance, grantMonthlyCredits } from "@/lib/credits";
import { makeTestClerkId, requireTestDatabase } from "./_env";

async function main() {
  requireTestDatabase();

  const db = getDb();
  const clerkId = makeTestClerkId("grant");
  const testUser = await ensureUser(clerkId, `${clerkId}@example.test`);

  try {
    const first = await grantMonthlyCredits(testUser.id);
    const second = await grantMonthlyCredits(testUser.id);
    const balance = await getBalance(testUser.id);

    const [countRow] = await db
      .select({ count: dsql<number>`COUNT(*)::int` })
      .from(creditLedger)
      .where(
        and(
          eq(creditLedger.userId, testUser.id),
          eq(creditLedger.reason, "monthly_grant")
        )
      );

    const grantCount = Number(countRow?.count ?? 0);

    console.log("Grant idempotency test results:");
    console.log(`- Month key (Africa/Lagos): ${first.monthKey}`);
    console.log(`- First call granted: ${first.granted} (+${first.baseGranted})`);
    console.log(`- Second call granted: ${second.granted} (+${second.baseGranted})`);
    console.log(`- Grant rows in ledger: ${grantCount}`);
    console.log(`- Final balance: ${balance}`);

    assert.equal(first.granted, true, "First grant must insert a row");
    assert.equal(second.granted, false, "Second grant must be a no-op");
    assert.equal(grantCount, 1, "Exactly one monthly_grant row must exist");
    assert.equal(
      balance,
      PLAN_CREDITS.free.monthlyBaseCredits,
      "Balance must equal one Free monthly grant"
    );

    console.log("PASS: calling grantMonthlyCredits twice creates only one grant.");
  } finally {
    await db.delete(users).where(eq(users.id, testUser.id));
  }
}

main().catch((err) => {
  console.error("FAIL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
