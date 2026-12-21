import "server-only";
import { getDb, webhookEvents } from "@/db";
import { applySuccessfulPayment, getPaymentByReference } from "@/lib/payments";
import {
  verifyPaystackWebhookSignature,
  type VerifiedPaystackTransaction,
} from "@/lib/paystack";

export interface WebhookHandleResult {
  status: 200 | 400 | 401;
  body: Record<string, unknown>;
}

/**
 * Processes a raw Paystack webhook request:
 * 1. Verifies HMAC-SHA512 signature over the exact raw body.
 * 2. Deduplicates charge.success events via webhook_events.
 * 3. Confirms the reference exists in payments and applies it idempotently.
 */
export async function handlePaystackWebhook(input: {
  rawBody: string;
  signature: string | null;
  secretKeyOverride?: string;
}): Promise<WebhookHandleResult> {
  const isValid = verifyPaystackWebhookSignature(
    input.rawBody,
    input.signature,
    input.secretKeyOverride
  );

  if (!isValid) {
    return {
      status: 401,
      body: { error: "Invalid signature." },
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(input.rawBody);
  } catch {
    return {
      status: 400,
      body: { error: "Invalid JSON payload." },
    };
  }

  if (!parsed || typeof parsed !== "object") {
    return {
      status: 400,
      body: { error: "Invalid webhook payload." },
    };
  }

  const record = parsed as Record<string, unknown>;
  const eventType = typeof record.event === "string" ? record.event : "";

  if (eventType !== "charge.success") {
    return {
      status: 200,
      body: { received: true },
    };
  }

  const data =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : null;

  if (!data) {
    return {
      status: 200,
      body: { received: true },
    };
  }

  const reference =
    typeof data.reference === "string" ? data.reference.trim() : "";
  const paystackId =
    data.id !== undefined && data.id !== null ? String(data.id).trim() : "";

  if (!reference) {
    return {
      status: 200,
      body: { received: true },
    };
  }

  const eventKey = `${eventType}:${paystackId || reference}`;
  const db = getDb();

  const inserted = await db
    .insert(webhookEvents)
    .values({ eventKey })
    .onConflictDoNothing()
    .returning({ eventKey: webhookEvents.eventKey });

  if (inserted.length === 0) {
    return {
      status: 200,
      body: { received: true, duplicate: true },
    };
  }

  const payment = await getPaymentByReference(reference);
  if (!payment) {
    return {
      status: 200,
      body: { received: true },
    };
  }

  const verifiedTx: VerifiedPaystackTransaction = {
    id: paystackId,
    reference,
    status: typeof data.status === "string" ? data.status.toLowerCase() : "",
    amountKobo: typeof data.amount === "number" ? Math.trunc(data.amount) : 0,
    currency:
      typeof data.currency === "string" ? data.currency.toUpperCase() : "",
    paidAt: typeof data.paid_at === "string" ? data.paid_at : null,
  };

  const applied = await applySuccessfulPayment(reference, verifiedTx);
  if (!applied.ok) {
    console.error("[paystack/webhook] Payment not applied", {
      reference,
      reason: applied.reason,
    });
  }

  return {
    status: 200,
    body: { received: true },
  };
}
