import assert from "node:assert/strict";
import { eq, sql as dsql } from "drizzle-orm";
import { getLagosMonthKey } from "@/config/credits";
import { creditLedger, echoTaste, getDb, userPlans, users } from "@/db";
import { ensureUser, grantMonthlyCredits } from "@/lib/credits";
import { makeTestClerkId, requireTestDatabase } from "./_env";

async function main() {
  requireTestDatabase();

  const db = getDb();
  const clerkId = makeTestClerkId("cascade");
  const testUser = await ensureUser(clerkId, `${clerkId}@example.test`);

  // Populate rows in every user-scoped table.
  await grantMonthlyCredits(testUser.id);
  await db.insert(echoTaste).values({
    userId: testUser.id,
    voiceMonth: getLagosMonthKey(),
    voiceUsed: 1,
    videoUsed: false,
  });

  const before = {
    plans: await countRows(db, userPlans, eq(userPlans.userId, testUser.id)),
    ledger: await countRows(db, creditLedger, eq(creditLedger.userId, testUser.id)),
    taste: await countRows(db, echoTaste, eq(echoTaste.userId, testUser.id)),
  };

  assert.equal(before.plans, 1, "Expected 1 user_plans row before delete");
  assert.ok(before.ledger >= 1, "Expected ledger rows before delete");
  assert.equal(before.taste, 1, "Expected 1 echo_taste row before delete");

  // Delete the user row; ON DELETE CASCADE must remove all child rows.
  await db.delete(users).where(eq(users.id, testUser.id));

  const after = {
    users: await countRows(db, users, eq(users.id, testUser.id)),
    plans: await countRows(db, userPlans, eq(userPlans.userId, testUser.id)),
    ledger: await countRows(db, creditLedger, eq(creditLedger.userId, testUser.id)),
    taste: await countRows(db, echoTaste, eq(echoTaste.userId, testUser.id)),
  };

  console.log("Cascade delete test results:");
  console.log(`- Before delete: plans=${before.plans}, ledger=${before.ledger}, taste=${before.taste}`);
  console.log(`- After delete: users=${after.users}, plans=${after.plans}, ledger=${after.ledger}, taste=${after.taste}`);

  assert.equal(after.users, 0, "User row must be deleted");
  assert.equal(after.plans, 0, "user_plans row must cascade delete");
  assert.equal(after.ledger, 0, "credit_ledger rows must cascade delete");
  assert.equal(after.taste, 0, "echo_taste row must cascade delete");

  console.log("PASS: deleting a test user deletes all of its rows.");
}

async function countRows(
  db: ReturnType<typeof getDb>,
  table: typeof users | typeof userPlans | typeof creditLedger | typeof echoTaste,
  whereClause: ReturnType<typeof eq>
): Promise<number> {
  const [row] = await db
    .select({ count: dsql<number>`COUNT(*)::int` })
    .from(table)
    .where(whereClause);
  return Number(row?.count ?? 0);
}

main().catch((err) => {
  console.error("FAIL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
