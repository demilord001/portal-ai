import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getPaystackSecretKey } from "@/lib/env";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

export interface InitializeTransactionInput {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
}

export interface InitializeTransactionOutput {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

export interface VerifiedPaystackTransaction {
  id: string;
  reference: string;
  status: string;
  amountKobo: number;
  currency: string;
  paidAt: string | null;
}

interface PaystackApiResponse<T> {
  status: boolean;
  message?: string;
  data?: T;
}

/**
 * Initializes a Paystack hosted checkout transaction.
 */
export async function initializePaystackTransaction(
  input: InitializeTransactionInput
): Promise<InitializeTransactionOutput> {
  const secretKey = getPaystackSecretKey();

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
    }),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as
    | PaystackApiResponse<{
        authorization_url?: string;
        access_code?: string;
        reference?: string;
      }>
    | null;

  if (
    !response.ok ||
    !payload?.status ||
    !payload.data?.authorization_url ||
    !payload.data.access_code ||
    !payload.data.reference
  ) {
    console.error("[paystack] initialize failed", {
      httpStatus: response.status,
      message: payload?.message ?? "Unknown Paystack error",
    });
    throw new Error("Could not start Paystack checkout.");
  }

  return {
    authorizationUrl: payload.data.authorization_url,
    accessCode: payload.data.access_code,
    reference: payload.data.reference,
  };
}

/**
 * Verifies a transaction directly with Paystack by reference.
 */
export async function verifyPaystackTransaction(
  reference: string
): Promise<VerifiedPaystackTransaction> {
  const secretKey = getPaystackSecretKey();
  const encodedRef = encodeURIComponent(reference);

  const response = await fetch(
    `${PAYSTACK_BASE_URL}/transaction/verify/${encodedRef}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
      cache: "no-store",
    }
  );

  const payload = (await response.json().catch(() => null)) as
    | PaystackApiResponse<{
        id?: number | string;
        reference?: string;
        status?: string;
        amount?: number;
        currency?: string;
        paid_at?: string | null;
      }>
    | null;

  if (!response.ok || !payload?.status || !payload.data) {
    console.error("[paystack] verify failed", {
      httpStatus: response.status,
      reference,
      message: payload?.message ?? "Unknown Paystack error",
    });
    throw new Error("Could not verify Paystack transaction.");
  }

  const data = payload.data;
  return {
    id: data.id !== undefined ? String(data.id) : "",
    reference: String(data.reference ?? reference),
    status: String(data.status ?? "unknown").toLowerCase(),
    amountKobo: typeof data.amount === "number" ? Math.trunc(data.amount) : 0,
    currency: String(data.currency ?? "").toUpperCase(),
    paidAt: typeof data.paid_at === "string" ? data.paid_at : null,
  };
}

/**
 * Verifies a Paystack webhook HMAC-SHA512 signature against the raw request body.
 */
export function verifyPaystackWebhookSignature(
  rawBody: string,
  signature: string | null,
  secretKeyOverride?: string
): boolean {
  if (!signature) return false;

  const secretKey = secretKeyOverride ?? getPaystackSecretKey();
  const expectedHex = createHmac("sha512", secretKey)
    .update(rawBody, "utf8")
    .digest("hex");

  const cleanSig = signature.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(cleanSig) || cleanSig.length !== expectedHex.length) {
    return false;
  }

  try {
    return timingSafeEqual(
      Buffer.from(expectedHex, "hex"),
      Buffer.from(cleanSig, "hex")
    );
  } catch {
    return false;
  }
}
