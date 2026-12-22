import "dotenv/config";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { creditLedger, getDb, users } from "@/db";
import { getBalance } from "@/lib/credits";
import { requireTestDatabase } from "./_env";

async function main() {
  requireTestDatabase();

  const email = process.argv[2]?.trim().toLowerCase();
  const rawAmount = process.argv[3]?.trim();
  const amount = Number(rawAmount);

  if (!email || !rawAmount || !Number.isInteger(amount) || amount === 0) {
    console.error(
      "Usage: npx tsx scripts/grant-credits.ts <email> <non-zero-integer-amount>"
    );
    process.exit(1);
  }

  const db = getDb();
  const [user] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    console.error(`No Portal user found with email: ${email}`);
    process.exit(1);
  }

  const referenceId = `manual_grant:${Date.now()}:${randomUUID()}`;
  await db.insert(creditLedger).values({
    userId: user.id,
    delta: amount,
    reason: "adjustment",
    referenceId,
  });

  const newBalance = await getBalance(user.id);
  console.log(
    `Granted ${amount} credits to ${user.email} (ref: ${referenceId}). New balance: ${newBalance}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
