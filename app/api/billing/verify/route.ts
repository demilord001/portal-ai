import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { PLANS_DETAIL } from "@/config/plans";
import { isClerkConfigured } from "@/lib/clerk";
import { getBalance } from "@/lib/credits";
import {
  isDatabaseConfigured,
  isPaymentsEnabled,
  isPaystackConfigured,
} from "@/lib/env";
import {
  applySuccessfulPayment,
  getPaymentByReference,
  markPaymentTerminalStatus,
} from "@/lib/payments";
import { verifyPaystackTransaction } from "@/lib/paystack";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference")?.trim() ?? "";

  if (!reference || reference.length > 128) {
    return NextResponse.json(
      { error: "Missing payment reference." },
      { status: 400, headers: NO_STORE }
    );
  }

  try {
    const dbUser = await ensureDbUserForClerkUser(userId);
    const payment = await getPaymentByReference(reference);

    if (!payment || payment.userId !== dbUser.id) {
      return NextResponse.json(
        { error: "Payment not found." },
        { status: 404, headers: NO_STORE }
      );
    }

    const planName = PLANS_DETAIL[payment.plan].name;

    if (payment.status === "success") {
      const balance = await getBalance(dbUser.id);
      return NextResponse.json(
        {
          status: "success",
          plan: payment.plan,
          planName,
          balance,
        },
        { status: 200, headers: NO_STORE }
      );
    }

    if (payment.status === "failed" || payment.status === "abandoned") {
      return NextResponse.json(
        {
          status: "failed",
          plan: payment.plan,
          planName,
        },
        { status: 200, headers: NO_STORE }
      );
    }

    const verified = await verifyPaystackTransaction(reference);

    if (verified.status === "success") {
      const applied = await applySuccessfulPayment(reference, verified);
      if (!applied.ok) {
        console.error("[billing/verify] Payment verification mismatch", {
          reference,
          reason: applied.reason,
        });
        await markPaymentTerminalStatus(reference, "failed").catch(
          () => undefined
        );
        return NextResponse.json(
          {
            status: "failed",
            plan: payment.plan,
            planName,
          },
          { status: 200, headers: NO_STORE }
        );
      }

      return NextResponse.json(
        {
          status: "success",
          plan: applied.plan,
          planName: PLANS_DETAIL[applied.plan].name,
          balance: applied.balance,
        },
        { status: 200, headers: NO_STORE }
      );
    }

    if (verified.status === "failed" || verified.status === "abandoned") {
      await markPaymentTerminalStatus(
        reference,
        verified.status === "abandoned" ? "abandoned" : "failed"
      );
      return NextResponse.json(
        {
          status: "failed",
          plan: payment.plan,
          planName,
        },
        { status: 200, headers: NO_STORE }
      );
    }

    return NextResponse.json(
      {
        status: "pending",
        plan: payment.plan,
        planName,
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (err) {
    console.error("[billing/verify] Verification error", {
      reference,
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: "We could not verify this payment right now. Please try again." },
      { status: 500, headers: NO_STORE }
    );
  }
}
