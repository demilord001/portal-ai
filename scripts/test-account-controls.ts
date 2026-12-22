import assert from "node:assert/strict";
import { eq, sql as dsql } from "drizzle-orm";
import { getLagosMonthKey } from "@/config/credits";
import {
  assets,
  conversations,
  creditLedger,
  echoTaste,
  getDb,
  messages,
  payments,
  userPlans,
  users,
} from "@/db";
import {
  deleteUserDataByClerkId,
  getUserAccountExportFromDb,
} from "@/lib/account-db";
import { ensureUser, grantMonthlyCredits } from "@/lib/credits";
import { createPendingPayment } from "@/lib/payments";
import { makeTestClerkId, requireTestDatabase } from "./_env";

async function countRows(
  db: ReturnType<typeof getDb>,
  table:
    | typeof users
    | typeof userPlans
    | typeof creditLedger
    | typeof echoTaste
    | typeof payments
    | typeof conversations
    | typeof messages
    | typeof assets,
  whereClause: ReturnType<typeof eq>
): Promise<number> {
  const [row] = await db
    .select({ count: dsql<number>`COUNT(*)::int` })
    .from(table)
    .where(whereClause);
  return Number(row?.count ?? 0);
}

async function main() {
  requireTestDatabase();
  const db = getDb();

  const clerkIdA = makeTestClerkId("acct_a");
  const clerkIdB = makeTestClerkId("acct_b");

  const userA = await ensureUser(clerkIdA, `${clerkIdA}@example.test`);
  const userB = await ensureUser(clerkIdB, `${clerkIdB}@example.test`);

  try {
    // Seed user A and user B with distinct plans, ledger entries, taste rows, and payments.
    await grantMonthlyCredits(userA.id);
    await grantMonthlyCredits(userB.id);

    await db.insert(echoTaste).values([
      {
        userId: userA.id,
        voiceMonth: getLagosMonthKey(),
        voiceUsed: 1,
        videoUsed: false,
      },
      {
        userId: userB.id,
        voiceMonth: getLagosMonthKey(),
        voiceUsed: 2,
        videoUsed: true,
      },
    ]);

    const paymentA = await createPendingPayment(userA.id, "starter");
    const paymentB = await createPendingPayment(userB.id, "pro");

    const [convA] = await db
      .insert(conversations)
      .values({ userId: userA.id, assistant: "quill", title: "Test A" })
      .returning();
    const [convB] = await db
      .insert(conversations)
      .values({ userId: userB.id, assistant: "quill", title: "Test B" })
      .returning();

    await db.insert(messages).values([
      { conversationId: convA!.id, role: "user", content: "Hello A" },
      { conversationId: convB!.id, role: "user", content: "Hello B" },
    ]);

    await db.insert(assets).values([
      {
        userId: userA.id,
        conversationId: convA!.id,
        kind: "image",
        url: "https://example.invalid/a.webp",
        storageKey: "lumen/a.webp",
        mime: "image/webp",
      },
      {
        userId: userB.id,
        conversationId: convB!.id,
        kind: "image",
        url: "https://example.invalid/b.webp",
        storageKey: "lumen/b.webp",
        mime: "image/webp",
      },
    ]);

    // 1. Test data download isolation: user A's export contains ONLY user A's data.
    const exportA = await getUserAccountExportFromDb(userA.id);
    assert.equal(exportA.user?.id, userA.id, "Export must match user A");
    assert.equal(
      exportA.user?.email,
      userA.email,
      "Export email must match user A"
    );
    assert.ok(exportA.plan !== null, "Export must include user A's plan");
    assert.ok(
      exportA.creditLedger.length >= 1,
      "Export must include user A's credit ledger"
    );
    assert.equal(
      exportA.payments.length,
      1,
      "Export must include only user A's payment"
    );
    assert.equal(
      exportA.payments[0]?.reference,
      paymentA.reference,
      "Export payment must belong to user A"
    );
    assert.ok(
      exportA.payments.every((p) => p.reference !== paymentB.reference),
      "Export must never include user B's payment"
    );

    const userBLedgerRows = await db
      .select({ id: creditLedger.id })
      .from(creditLedger)
      .where(eq(creditLedger.userId, userB.id));
    const userBLedgerIds = new Set(userBLedgerRows.map((r) => r.id));
    assert.ok(
      exportA.creditLedger.every((entry) => !userBLedgerIds.has(entry.id)),
      "Export must never include user B's credit ledger entries"
    );

    console.log("PASS: data download export contains only the requesting user's data.");

    // 2. Test transactional account deletion removes all rows for user A, leaving user B untouched.
    const deleteResult = await deleteUserDataByClerkId(clerkIdA);
    assert.equal(deleteResult.deletedCount, 1, "Expected 1 deleted user row");

    const afterA = {
      users: await countRows(db, users, eq(users.id, userA.id)),
      plans: await countRows(db, userPlans, eq(userPlans.userId, userA.id)),
      ledger: await countRows(
        db,
        creditLedger,
        eq(creditLedger.userId, userA.id)
      ),
      taste: await countRows(db, echoTaste, eq(echoTaste.userId, userA.id)),
      payments: await countRows(db, payments, eq(payments.userId, userA.id)),
      conversations: await countRows(
        db,
        conversations,
        eq(conversations.userId, userA.id)
      ),
      messages: await countRows(
        db,
        messages,
        eq(messages.conversationId, convA!.id)
      ),
      assets: await countRows(db, assets, eq(assets.userId, userA.id)),
    };

    assert.equal(afterA.users, 0, "User A row must be deleted");
    assert.equal(afterA.plans, 0, "User A user_plans row must be deleted");
    assert.equal(afterA.ledger, 0, "User A credit_ledger rows must be deleted");
    assert.equal(afterA.taste, 0, "User A echo_taste row must be deleted");
    assert.equal(afterA.payments, 0, "User A payments rows must be deleted");
    assert.equal(
      afterA.conversations,
      0,
      "User A conversations rows must be deleted"
    );
    assert.equal(afterA.messages, 0, "User A messages rows must be deleted");
    assert.equal(afterA.assets, 0, "User A assets rows must be deleted");

    const afterBUsers = await countRows(db, users, eq(users.id, userB.id));
    assert.equal(afterBUsers, 1, "User B must remain untouched");
    const afterBConvs = await countRows(
      db,
      conversations,
      eq(conversations.userId, userB.id)
    );
    assert.equal(afterBConvs, 1, "User B conversations must remain untouched");

    console.log("PASS: transactional account delete removes all user A rows without affecting user B.");
  } finally {
    // Clean up user B (and user A if a prior assertion failed).
    await deleteUserDataByClerkId(clerkIdA).catch(() => undefined);
    await deleteUserDataByClerkId(clerkIdB).catch(() => undefined);
  }
}

main().catch((err) => {
  console.error("FAIL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
