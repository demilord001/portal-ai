import assert from "node:assert/strict";
import { and, eq, sql as dsql } from "drizzle-orm";
import { creditLedger, getDb, getSql, users } from "@/db";
import {
  chargeCredits,
  ensureUser,
  getBalance,
  refundCredits,
} from "@/lib/credits";
import { makeTestClerkId, requireTestDatabase } from "./_env";

async function main() {
  requireTestDatabase();

  const db = getDb();
  const sql = getSql();
  const clerkId = makeTestClerkId("refund");
  const testUser = await ensureUser(clerkId, `${clerkId}@example.test`);

  try {
    await sql`
      INSERT INTO credit_ledger (user_id, delta, reason, reference_id)
      VALUES (${testUser.id}::uuid, 100, 'adjustment'::credit_reason, 'seed:refund-test')
    `;

    const refId = `job:${Date.now()}`;
    const charge = await chargeCredits(testUser.id, 60, {
      assistant: "lumen",
      tool: "picture_creator",
      referenceId: refId,
    });
    assert.equal(charge.ok, true, "Initial charge should succeed");
    assert.equal(charge.balance, 40, "Balance after 60 credit charge should be 40");

    const firstRefund = await refundCredits(testUser.id, refId);
    const secondRefund = await refundCredits(testUser.id, refId);
    const finalBalance = await getBalance(testUser.id);

    const [countRow] = await db
      .select({ count: dsql<number>`COUNT(*)::int` })
      .from(creditLedger)
      .where(
        and(
          eq(creditLedger.userId, testUser.id),
          eq(creditLedger.reason, "refund")
        )
      );

    const refundCount = Number(countRow?.count ?? 0);

    console.log("Refund once test results:");
    console.log(`- Balance after charge: ${charge.balance}`);
    console.log(`- First refund: refunded=${firstRefund.refunded}, amount=${firstRefund.amount}, balance=${firstRefund.balance}`);
    console.log(`- Second refund: refunded=${secondRefund.refunded}, reason=${secondRefund.reason}, balance=${secondRefund.balance}`);
    console.log(`- Refund rows in ledger: ${refundCount}`);
    console.log(`- Final balance: ${finalBalance}`);

    assert.equal(firstRefund.refunded, true, "First refund must credit back 60");
    assert.equal(firstRefund.amount, 60, "Refund amount must match original charge");
    assert.equal(secondRefund.refunded, false, "Second refund must do nothing");
    assert.equal(secondRefund.reason, "already_refunded");
    assert.equal(refundCount, 1, "Exactly one refund row must exist");
    assert.equal(finalBalance, 100, "Final balance must return to 100");

    console.log("PASS: refund works once and a second refund does nothing.");
  } finally {
    await db.delete(users).where(eq(users.id, testUser.id));
  }
}

main().catch((err) => {
  console.error("FAIL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
