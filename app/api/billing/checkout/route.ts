import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { isClerkConfigured } from "@/lib/clerk";
import {
  isDatabaseConfigured,
  isPaymentsEnabled,
  isPaystackConfigured,
} from "@/lib/env";
import {
  countRecentCheckoutAttempts,
  createPendingPayment,
  markPaymentTerminalStatus,
} from "@/lib/payments";
import { initializePaystackTransaction } from "@/lib/paystack";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

const checkoutBodySchema = z.object({
  plan: z.enum(["starter", "pro"]),
});

function resolveAppOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  if (!isPaymentsEnabled()) {
    return NextResponse.json(
      { error: "Paid plans are not open yet." },
      { status: 403, headers: NO_STORE }
    );
  }

  if (!isClerkConfigured) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 503, headers: NO_STORE }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401, headers: NO_STORE }
    );
  }

  if (!isDatabaseConfigured() || !isPaystackConfigured()) {
    return NextResponse.json(
      { error: "Payments are temporarily unavailable." },
      { status: 503, headers: NO_STORE }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400, headers: NO_STORE }
    );
  }

  const parsed = checkoutBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please choose Starter or Pro." },
      { status: 400, headers: NO_STORE }
    );
  }

  try {
    const dbUser = await ensureDbUserForClerkUser(userId);
    const recentAttempts = await countRecentCheckoutAttempts(dbUser.id, 10);
    if (recentAttempts >= 5) {
      return NextResponse.json(
        {
          error:
            "Too many checkout attempts. Please wait a few minutes and try again.",
        },
        { status: 429, headers: NO_STORE }
      );
    }

    const payment = await createPendingPayment(dbUser.id, parsed.data.plan);
    const callbackUrl = `${resolveAppOrigin(request)}/billing/callback`;

    try {
      const initialized = await initializePaystackTransaction({
        email: dbUser.email,
        amountKobo: payment.amountKobo,
        reference: payment.reference,
        callbackUrl,
      });

      return NextResponse.json(
        { authorization_url: initialized.authorizationUrl },
        { status: 200, headers: NO_STORE }
      );
    } catch (paystackError) {
      await markPaymentTerminalStatus(payment.reference, "failed").catch(
        () => undefined
      );
      console.error("[billing/checkout] Paystack initialization error", {
        plan: parsed.data.plan,
        reference: payment.reference,
        message:
          paystackError instanceof Error
            ? paystackError.message
            : "Unknown error",
      });
      return NextResponse.json(
        { error: "We could not start checkout right now. Please try again." },
        { status: 502, headers: NO_STORE }
      );
    }
  } catch (err) {
    console.error("[billing/checkout] Unexpected error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: "We could not start checkout right now. Please try again." },
      { status: 500, headers: NO_STORE }
    );
  }
}
