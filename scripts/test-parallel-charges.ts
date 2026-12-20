import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import { getDb, getSql, users } from "@/db";
import { chargeCredits, ensureUser, getBalance } from "@/lib/credits";
import { makeTestClerkId, requireTestDatabase } from "./_env";

async function main() {
  requireTestDatabase();

  const db = getDb();
  const sql = getSql();
  const clerkId = makeTestClerkId("parallel");
  const testUser = await ensureUser(clerkId, `${clerkId}@example.test`);

  try {
    // Seed exact starting balance of 200 credits.
    await sql`
      INSERT INTO credit_ledger (user_id, delta, reason, reference_id)
      VALUES (${testUser.id}::uuid, 200, 'adjustment'::credit_reason, 'seed:parallel-test')
    `;

    const startingBalance = await getBalance(testUser.id);
    assert.equal(startingBalance, 200, "Expected starting balance of 200");

    // Fire 50 parallel charges of 20 credits each (1,000 credits attempted).
    const attempts = 50;
    const chargeAmount = 20;
    const results = await Promise.all(
      Array.from({ length: attempts }, (_, index) =>
        chargeCredits(testUser.id, chargeAmount, {
          assistant: "quill",
          tool: "email",
          referenceId: `parallel:${index}`,
        })
      )
    );

    const succeeded = results.filter((r) => r.ok).length;
    const insufficient = results.filter(
      (r) => !r.ok && r.reason === "insufficient"
    ).length;
    const finalBalance = await getBalance(testUser.id);

    console.log("Parallel charge test results:");
    console.log(`- Starting balance: ${startingBalance}`);
    console.log(`- Parallel attempts: ${attempts} x ${chargeAmount} credits`);
    console.log(`- Succeeded: ${succeeded}`);
    console.log(`- Rejected (insufficient): ${insufficient}`);
    console.log(`- Final balance: ${finalBalance}`);

    assert.equal(succeeded, 10, "Expected exactly 10 charges to succeed");
    assert.equal(insufficient, 40, "Expected exactly 40 charges to be rejected");
    assert.equal(finalBalance, 0, "Expected final balance to be 0");
    assert.ok(finalBalance >= 0, "Balance must never go below zero");

    console.log("PASS: 50 parallel charges never overdrew the balance.");
  } finally {
    await db.delete(users).where(eq(users.id, testUser.id));
  }
}

main().catch((err) => {
  console.error("FAIL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
