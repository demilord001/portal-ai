import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import {
  isDatabaseConfigured,
  isPaymentsEnabled,
  isPaystackConfigured,
} from "@/lib/env";
import { startBillingCheckout } from "@/lib/payments";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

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

  const plan =
    body && typeof body === "object" && "plan" in body
      ? (body as { plan: unknown }).plan
      : null;

  try {
    const dbUser = await ensureDbUserForClerkUser(userId);
    const result = await startBillingCheckout({
      userId: dbUser.id,
      email: dbUser.email,
      plan,
      appOrigin: resolveAppOrigin(request),
    });

    return NextResponse.json(result.body, {
      status: result.status,
      headers: NO_STORE,
    });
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
