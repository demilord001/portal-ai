import { NextResponse } from "next/server";
import {
  isDatabaseConfigured,
  isPaymentsEnabled,
  isPaystackConfigured,
} from "@/lib/env";
import { handlePaystackWebhook } from "@/lib/paystack-webhook";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isPaymentsEnabled()) {
    return NextResponse.json(
      { error: "Payments are disabled." },
      { status: 403 }
    );
  }

  if (!isDatabaseConfigured() || !isPaystackConfigured()) {
    return NextResponse.json(
      { error: "Payments are temporarily unavailable." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature =
    request.headers.get("x-paystack-signature") ??
    request.headers.get("paystack-signature");

  try {
    const result = await handlePaystackWebhook({ rawBody, signature });
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    console.error("[paystack/webhook] Unexpected error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
