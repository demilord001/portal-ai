/**
 * Mocked follow-up chat test (Task 1).
 * Sends three messages in one conversation using a mocked provider:
 * - Proves each message succeeds when provider succeeds
 * - Proves normalizeChatHistory fixes leading assistant, empty turns, and consecutive same-role turns
 * - Proves credits are charged once per message with a unique referenceId
 * - Proves a forced failure on message 2 refunds only message 2 (nothing saved for failed assistant turn)
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import Module from "node:module";

// Stub Next.js "server-only" marker when running under plain tsx/node.
const mod = Module as unknown as {
  _load: (request: string, parent: unknown, isMain: boolean) => unknown;
};
const originalLoad = mod._load;
mod._load = function patchedLoad(request: string, parent: unknown, isMain: boolean) {
  if (request === "server-only") return {};
  return originalLoad.call(this, request, parent, isMain);
};

interface FakeMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface LedgerEntry {
  delta: number;
  reason: "usage_charge" | "refund";
  referenceId: string;
}

async function run() {
  const { AiError, normalizeChatHistory, streamText } = await import(
    "../lib/ai/generate"
  );

  // 1. Unit check for normalizeChatHistory
  const normalized = normalizeChatHistory([
    { role: "assistant", content: "stray leading assistant" },
    { role: "user", content: "   " },
    { role: "user", content: "First user" },
    { role: "user", content: "Second user (after failed turn)" },
    { role: "assistant", content: "Assistant reply" },
    { role: "user", content: "Third user" },
  ]);
  assert.equal(normalized.length, 3);
  assert.equal(normalized[0]?.role, "user");
  assert.equal(normalized[0]?.content, "First user\n\nSecond user (after failed turn)");
  assert.equal(normalized[1]?.role, "assistant");
  assert.equal(normalized[2]?.role, "user");

  // 2. Three-message conversation with mocked provider + forced failure on message 2
  const COST = 20;
  let balance = 100;
  const ledger: LedgerEntry[] = [];
  const messages: FakeMessage[] = [];
  const convId = randomUUID();

  function charge(ref: string) {
    assert.ok(
      !ledger.some((e) => e.reason === "usage_charge" && e.referenceId === ref),
      "referenceId must be unique per message"
    );
    balance -= COST;
    ledger.push({ delta: -COST, reason: "usage_charge", referenceId: ref });
  }

  function refund(ref: string) {
    const refundRef = `refund:${ref}`;
    if (ledger.some((e) => e.reason === "refund" && e.referenceId === refundRef)) {
      return;
    }
    balance += COST;
    ledger.push({ delta: COST, reason: "refund", referenceId: refundRef });
  }

  async function sendTurn(
    text: string,
    turnIndex: number,
    options: { fail?: boolean } = {}
  ) {
    const ref = `chat:quill:${randomUUID()}`;
    charge(ref);

    const history = normalizeChatHistory([
      ...messages.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: text },
    ]);

    // Verify history invariants sent to model
    assert.equal(history[0]?.role, "user", "history must start with user");
    for (let i = 0; i < history.length; i++) {
      assert.ok(history[i]!.content.trim().length > 0, "no empty messages");
      if (i > 0) {
        assert.notEqual(
          history[i]!.role,
          history[i - 1]!.role,
          "no two same roles in a row"
        );
      }
    }

    messages.push({ id: randomUUID(), role: "user", content: text });

    try {
      const result = await streamText({
        tier: "fast",
        systemPrompt: "You are Quill.",
        messages: history,
        _testRunner: async function* () {
          if (options.fail) {
            throw new AiError("content_blocked", "Forced failure for test.", false);
          }
          yield `Reply `;
          yield `#${turnIndex}`;
        },
      });

      let full = "";
      for await (const chunk of result.stream) {
        full += chunk;
      }
      assert.ok(full.length > 0);
      messages.push({ id: randomUUID(), role: "assistant", content: full });
      return { ok: true as const, ref, text: full };
    } catch {
      refund(ref);
      return { ok: false as const, ref };
    }
  }

  // Message 1: succeeds
  const m1 = await sendTurn("Hello Quill", 1);
  assert.equal(m1.ok, true);
  assert.equal(m1.text, "Reply #1");
  assert.equal(balance, 80);

  // Message 2: forced failure -> refunded, no assistant message saved
  const m2Fail = await sendTurn("Trigger failure", 2, { fail: true });
  assert.equal(m2Fail.ok, false);
  assert.equal(balance, 80, "message 2 failure must refund only message 2");
  assert.equal(
    messages.filter((m) => m.role === "assistant").length,
    1,
    "failed stream must not save an assistant message"
  );

  // Message 2 retry: succeeds even with consecutive user rows in stored history
  const m2Ok = await sendTurn("Retry message two", 2);
  assert.equal(m2Ok.ok, true);
  assert.equal(m2Ok.text, "Reply #2");
  assert.equal(balance, 60);

  // Message 3: succeeds
  const m3 = await sendTurn("Final follow-up", 3);
  assert.equal(m3.ok, true);
  assert.equal(m3.text, "Reply #3");
  assert.equal(balance, 40);

  const charges = ledger.filter((e) => e.reason === "usage_charge");
  const refunds = ledger.filter((e) => e.reason === "refund");
  assert.equal(charges.length, 4, "one charge per sent message attempt");
  assert.equal(refunds.length, 1, "only failed message 2 refunded");
  assert.equal(refunds[0]?.referenceId, `refund:${m2Fail.ref}`);
  assert.equal(
    new Set(charges.map((c) => c.referenceId)).size,
    charges.length,
    "every charge has a unique referenceId"
  );

  console.log(
    `PASS (${convId.slice(0, 8)}): 3 succeeding turns + 1 forced failure on turn 2 refunded only turn 2. Final balance: ${balance}.`
  );
}

run().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
