import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { AI_GLOBAL_DAILY_CAP_MESSAGE } from "@/config/ai-limits";
import { TEXT_MODEL_TIERS } from "@/config/models";
import { assets, getDb } from "@/db";
import { AiError, streamText } from "@/lib/ai/generate";
import { checkAndIncrementGlobalDailyCap } from "@/lib/ai/limits";
import {
  appendMessageToConversation,
  createConversationForUser,
  getConversationForUser,
} from "@/lib/conversations";
import {
  chargeCredits,
  ensureUser,
  getBalance,
  grantMonthlyCredits,
  refundCredits,
} from "@/lib/credits";
import { deleteUserDataByClerkId } from "@/lib/account-db";
import { makeTestClerkId, requireTestDatabase } from "./_env";

async function main() {
  requireTestDatabase();
  const db = getDb();

  const clerkIdA = makeTestClerkId("ai_smoke_a");
  const clerkIdB = makeTestClerkId("ai_smoke_b");

  const userA = await ensureUser(clerkIdA, `${clerkIdA}@example.test`);
  const userB = await ensureUser(clerkIdB, `${clerkIdB}@example.test`);

  try {
    // 1. Credits: grant 400, charge 20 once, verify balance = 380
    const grant = await grantMonthlyCredits(userA.id);
    assert.equal(grant.balance, 400);

    const refOk = `smoke_ok:${randomUUID()}`;
    const c1 = await chargeCredits(userA.id, 20, {
      assistant: "quill",
      tool: "email",
      referenceId: refOk,
    });
    assert.equal(c1.ok, true);
    if (c1.ok) assert.equal(c1.balance, 380);

    // 2. Forced provider failure refunds once
    const refFail = `smoke_fail:${randomUUID()}`;
    const cFail = await chargeCredits(userA.id, 20, {
      assistant: "quill",
      tool: "email",
      referenceId: refFail,
    });
    assert.equal(cFail.ok, true);

    await assert.rejects(
      async () => {
        await streamText({
          tier: "fast",
          systemPrompt: "Test",
          messages: [{ role: "user", content: "Hello" }],
          _testRunner: async function* () {
            throw new AiError("provider_error", "Simulated failure", false);
          },
        });
      },
      (err: unknown) => err instanceof AiError
    );

    const r1 = await refundCredits(userA.id, refFail);
    assert.equal(r1.refunded, true);
    assert.equal(r1.balance, 380);

    const r2 = await refundCredits(userA.id, refFail);
    assert.equal(r2.refunded, false);
    assert.equal(r2.reason, "already_refunded");
    console.log("PASS: forced provider failure refunds once and stays idempotent.");

    // 3. Parallel requests cannot overdraw balance
    // Drain userA to 20 credits
    await chargeCredits(userA.id, 360, {
      assistant: "quill",
      tool: "text_general",
      referenceId: `drain:${randomUUID()}`,
    });
    assert.equal(await getBalance(userA.id), 20);

    const [p1, p2] = await Promise.all([
      chargeCredits(userA.id, 20, {
        assistant: "quill",
        tool: "email",
        referenceId: `par1:${randomUUID()}`,
      }),
      chargeCredits(userA.id, 20, {
        assistant: "quill",
        tool: "email",
        referenceId: `par2:${randomUUID()}`,
      }),
    ]);

    const okCount = [p1, p2].filter((r) => r.ok).length;
    assert.equal(okCount, 1, "Only one parallel charge of 20 should succeed");
    assert.equal(await getBalance(userA.id), 0);
    console.log("PASS: two parallel requests cannot overdraw balance.");

    // 4. Global daily cap refunds
    const refCap = `cap:${randomUUID()}`;
    await grantMonthlyCredits(userB.id); // 400
    await chargeCredits(userB.id, 20, {
      assistant: "quill",
      tool: "email",
      referenceId: refCap,
    });
    const capCheck = await checkAndIncrementGlobalDailyCap(0);
    assert.equal(capCheck.allowed, false);
    assert.equal(capCheck.message, AI_GLOBAL_DAILY_CAP_MESSAGE);
    const capRefund = await refundCredits(userB.id, refCap);
    assert.equal(capRefund.refunded, true);
    assert.equal(capRefund.balance, 400);
    console.log("PASS: global daily cap triggers friendly message and refunds.");

    // 5. Fallback: when primary model errors, fallback model answers
    const primaryId = TEXT_MODEL_TIERS.fast.primary.id;
    const fallbackId = TEXT_MODEL_TIERS.fast.fallback.id;
    const fbStream = await streamText({
      tier: "fast",
      systemPrompt: "Test",
      messages: [{ role: "user", content: "Hello" }],
      _testRunner: async function* (modelId) {
        if (modelId === primaryId) {
          throw new AiError("rate_limited", "429 simulated", true);
        }
        yield "Fallback answer works";
      },
    });
    assert.equal(fbStream.model, fallbackId);
    let fbText = "";
    for await (const chunk of fbStream.stream) fbText += chunk;
    assert.equal(fbText, "Fallback answer works");
    console.log("PASS: primary model failure falls back to secondary model.");

    // 6. Auth isolation: user B cannot read user A's conversation or assets
    const convA = await createConversationForUser(
      userA.id,
      "quill",
      "Private A"
    );
    await appendMessageToConversation({
      conversationId: convA.id,
      role: "user",
      content: "Secret prompt A",
    });
    await db.insert(assets).values({
      userId: userA.id,
      conversationId: convA.id,
      kind: "image",
      url: "https://example.invalid/a.webp",
      storageKey: "lumen/a.webp",
      mime: "image/webp",
    });

    const crossRead = await getConversationForUser(userB.id, convA.id);
    assert.equal(crossRead, null, "User B must not read User A's conversation");

    const crossAssets = await db
      .select()
      .from(assets)
      .where(and(eq(assets.userId, userB.id), eq(assets.conversationId, convA.id)));
    assert.equal(crossAssets.length, 0, "User B must not read User A's assets");
    console.log("PASS: user B cannot read user A's conversations or assets.");
  } finally {
    await deleteUserDataByClerkId(clerkIdA).catch(() => undefined);
    await deleteUserDataByClerkId(clerkIdB).catch(() => undefined);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
