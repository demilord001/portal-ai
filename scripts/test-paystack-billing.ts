import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { and, eq, inArray, sql as dsql } from "drizzle-orm";
import { PLAN_CREDITS } from "@/config/credits";
import {
  creditLedger,
  getDb,
  userPlans,
  users,
  webhookEvents,
} from "@/db";
import { ensureUser, getBalance, getCreditsSummary } from "@/lib/credits";
import {
  applySuccessfulPayment,
  createPendingPayment,
  getPaymentByReference,
  startBillingCheckout,
} from "@/lib/payments";
import { handlePaystackWebhook } from "@/lib/paystack-webhook";
import { makeTestClerkId, requireTestDatabase } from "./_env";

const TEST_PAYSTACK_SECRET = "sk_test_portal_mock_secret_key_for_tests";

function signPayload(rawBody: string, secret: string): string {
  return createHmac("sha512", secret).update(rawBody, "utf8").digest("hex");
}

function makeChargeSuccessPayload(input: {
  id: string;
  reference: string;
  amountKobo: number;
  currency?: string;
}) {
  return JSON.stringify({
    event: "charge.success",
    data: {
      id: input.id,
      reference: input.reference,
      status: "success",
      amount: input.amountKobo,
      currency: input.currency ?? "NGN",
      paid_at: new Date().toISOString(),
      metadata: {
        // Malicious client metadata must be ignored.
        plan: "pro",
        credits: 999999,
      },
    },
  });
}

async function main() {
  requireTestDatabase();

  const db = getDb();
  const createdUserIds: string[] = [];
  const createdEventKeys: string[] = [];

  try {
    // 1. Valid signed charge.success upgrades plan and adds plan + bonus credits once.
    {
      const clerkId = makeTestClerkId("pay_ok");
      const user = await ensureUser(clerkId, `${clerkId}@example.test`);
      createdUserIds.push(user.id);

      const payment = await createPendingPayment(user.id, "starter");
      const eventId = `evt_${Date.now()}_1`;
      createdEventKeys.push(`charge.success:${eventId}`);

      const rawBody = makeChargeSuccessPayload({
        id: eventId,
        reference: payment.reference,
        amountKobo: payment.amountKobo,
      });
      const sig = signPayload(rawBody, TEST_PAYSTACK_SECRET);

      const res = await handlePaystackWebhook({
        rawBody,
        signature: sig,
        secretKeyOverride: TEST_PAYSTACK_SECRET,
      });

      assert.equal(res.status, 200, "Valid webhook must return 200");

      const updatedPayment = await getPaymentByReference(payment.reference);
      assert.equal(updatedPayment?.status, "success");

      const [planRow] = await db
        .select()
        .from(userPlans)
        .where(eq(userPlans.userId, user.id));
      assert.equal(planRow?.plan, "starter", "Plan must upgrade to starter");
      assert.ok(planRow?.periodEnd, "period_end must be set");

      const ledgerRows = await db
        .select()
        .from(creditLedger)
        .where(eq(creditLedger.userId, user.id));
      assert.equal(ledgerRows.length, 2, "Must have purchase + promo_bonus rows");

      const balance = await getBalance(user.id);
      assert.equal(
        balance,
        PLAN_CREDITS.starter.monthlyTotalCredits,
        "Balance must equal starter base + bonus credits"
      );
      console.log("PASS 1: valid signed charge.success upgrades plan and credits once.");
    }

    // 2. Same event sent twice changes nothing the second time.
    {
      const clerkId = makeTestClerkId("pay_dup");
      const user = await ensureUser(clerkId, `${clerkId}@example.test`);
      createdUserIds.push(user.id);

      const payment = await createPendingPayment(user.id, "pro");
      const eventId = `evt_${Date.now()}_2`;
      createdEventKeys.push(`charge.success:${eventId}`);

      const rawBody = makeChargeSuccessPayload({
        id: eventId,
        reference: payment.reference,
        amountKobo: payment.amountKobo,
      });
      const sig = signPayload(rawBody, TEST_PAYSTACK_SECRET);

      const first = await handlePaystackWebhook({
        rawBody,
        signature: sig,
        secretKeyOverride: TEST_PAYSTACK_SECRET,
      });
      const second = await handlePaystackWebhook({
        rawBody,
        signature: sig,
        secretKeyOverride: TEST_PAYSTACK_SECRET,
      });

      assert.equal(first.status, 200);
      assert.equal(second.status, 200);
      assert.equal(second.body.duplicate, true);

      const balance = await getBalance(user.id);
      assert.equal(
        balance,
        PLAN_CREDITS.pro.monthlyTotalCredits,
        "Duplicate webhook must not double-grant credits"
      );
      console.log("PASS 2: duplicate webhook event changes nothing the second time.");
    }

    // 3. Wrong signature returns 401 and changes nothing.
    {
      const clerkId = makeTestClerkId("pay_badsig");
      const user = await ensureUser(clerkId, `${clerkId}@example.test`);
      createdUserIds.push(user.id);

      const payment = await createPendingPayment(user.id, "starter");
      const eventId = `evt_${Date.now()}_3`;
      const rawBody = makeChargeSuccessPayload({
        id: eventId,
        reference: payment.reference,
        amountKobo: payment.amountKobo,
      });

      const res = await handlePaystackWebhook({
        rawBody,
        signature: "deadbeef".repeat(16),
        secretKeyOverride: TEST_PAYSTACK_SECRET,
      });

      assert.equal(res.status, 401, "Wrong signature must return 401");

      const updatedPayment = await getPaymentByReference(payment.reference);
      assert.equal(updatedPayment?.status, "pending");
      assert.equal(await getBalance(user.id), 0);
      console.log("PASS 3: wrong signature returns 401 and changes nothing.");
    }

    // 4. Amount or currency mismatch is rejected and changes nothing.
    {
      const clerkId = makeTestClerkId("pay_mismatch");
      const user = await ensureUser(clerkId, `${clerkId}@example.test`);
      createdUserIds.push(user.id);

      const payment = await createPendingPayment(user.id, "pro");

      const amountMismatch = await applySuccessfulPayment(payment.reference, {
        id: "tx_mismatch_1",
        reference: payment.reference,
        status: "success",
        amountKobo: 1000, // wrong amount
        currency: "NGN",
        paidAt: new Date().toISOString(),
      });
      assert.equal(amountMismatch.ok, false);
      if (!amountMismatch.ok) {
        assert.equal(amountMismatch.reason, "amount_mismatch");
      }

      const currencyMismatch = await applySuccessfulPayment(payment.reference, {
        id: "tx_mismatch_2",
        reference: payment.reference,
        status: "success",
        amountKobo: payment.amountKobo,
        currency: "USD", // wrong currency
        paidAt: new Date().toISOString(),
      });
      assert.equal(currencyMismatch.ok, false);
      if (!currencyMismatch.ok) {
        assert.equal(currencyMismatch.reason, "currency_mismatch");
      }

      const after = await getPaymentByReference(payment.reference);
      assert.equal(after?.status, "pending");
      assert.equal(await getBalance(user.id), 0);
      console.log("PASS 4: amount and currency mismatches are rejected without changes.");
    }

    // 5. Webhook and verify processing the same payment in parallel add credits only once.
    {
      const clerkId = makeTestClerkId("pay_parallel");
      const user = await ensureUser(clerkId, `${clerkId}@example.test`);
      createdUserIds.push(user.id);

      const payment = await createPendingPayment(user.id, "starter");
      const eventId = `evt_${Date.now()}_5`;
      createdEventKeys.push(`charge.success:${eventId}`);

      const rawBody = makeChargeSuccessPayload({
        id: eventId,
        reference: payment.reference,
        amountKobo: payment.amountKobo,
      });
      const sig = signPayload(rawBody, TEST_PAYSTACK_SECRET);

      const [webhookRes, verifyRes] = await Promise.all([
        handlePaystackWebhook({
          rawBody,
          signature: sig,
          secretKeyOverride: TEST_PAYSTACK_SECRET,
        }),
        applySuccessfulPayment(payment.reference, {
          id: eventId,
          reference: payment.reference,
          status: "success",
          amountKobo: payment.amountKobo,
          currency: "NGN",
          paidAt: new Date().toISOString(),
        }),
      ]);

      assert.equal(webhookRes.status, 200);
      assert.equal(verifyRes.ok, true);

      const [ledgerCountRow] = await db
        .select({ count: dsql<number>`COUNT(*)::int` })
        .from(creditLedger)
        .where(
          and(
            eq(creditLedger.userId, user.id),
            eq(creditLedger.referenceId, payment.reference)
          )
        );
      assert.equal(
        Number(ledgerCountRow?.count ?? 0),
        2,
        "Parallel webhook + verify must create exactly 2 ledger rows (purchase + promo_bonus)"
      );
      assert.equal(
        await getBalance(user.id),
        PLAN_CREDITS.starter.monthlyTotalCredits
      );
      console.log("PASS 5: parallel webhook and verify add credits only once.");
    }

    // 6. With PAYMENTS_ENABLED=false, checkout refuses.
    {
      const prevPaymentsEnabled = process.env.PAYMENTS_ENABLED;
      process.env.PAYMENTS_ENABLED = "false";
      try {
        const res = await startBillingCheckout({
          userId: "00000000-0000-0000-0000-000000000000",
          email: "test@example.test",
          plan: "starter",
          appOrigin: "http://localhost:3000",
        });
        assert.equal(res.status, 403, "Checkout must refuse when PAYMENTS_ENABLED=false");
      } finally {
        if (prevPaymentsEnabled === undefined) {
          delete process.env.PAYMENTS_ENABLED;
        } else {
          process.env.PAYMENTS_ENABLED = prevPaymentsEnabled;
        }
      }
      console.log("PASS 6: checkout refuses when PAYMENTS_ENABLED=false.");
    }

    // 7. An expired period returns the user to Free without removing credits.
    {
      const clerkId = makeTestClerkId("pay_expired");
      const user = await ensureUser(clerkId, `${clerkId}@example.test`);
      createdUserIds.push(user.id);

      const payment = await createPendingPayment(user.id, "starter");
      const applied = await applySuccessfulPayment(payment.reference, {
        id: `tx_exp_${Date.now()}`,
        reference: payment.reference,
        status: "success",
        amountKobo: payment.amountKobo,
        currency: "NGN",
        paidAt: new Date().toISOString(),
      });
      assert.equal(applied.ok, true);

      // Move period_end into the past.
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
      await db
        .update(userPlans)
        .set({ periodEnd: pastDate })
        .where(eq(userPlans.userId, user.id));

      const summary = await getCreditsSummary(user.id);
      assert.equal(summary.plan, "free", "Expired paid plan must revert to free");
      assert.equal(summary.grant.periodEnd, null, "Free plan has null periodEnd");
      assert.ok(
        summary.balance >= PLAN_CREDITS.starter.monthlyTotalCredits,
        "Existing credits must never be removed on expiry"
      );
      console.log("PASS 7: expired period returns user to Free without removing credits.");
    }
  } finally {
    if (createdEventKeys.length > 0) {
      await db
        .delete(webhookEvents)
        .where(inArray(webhookEvents.eventKey, createdEventKeys))
        .catch(() => undefined);
    }
    if (createdUserIds.length > 0) {
      await db
        .delete(users)
        .where(inArray(users.id, createdUserIds))
        .catch(() => undefined);
    }
  }
}

main().catch((err) => {
  console.error("FAIL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
