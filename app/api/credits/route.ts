import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured } from "@/lib/env";
import { syncAndGetCreditsForClerkUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isClerkConfigured) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured yet." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const summary = await syncAndGetCreditsForClerkUser(userId);
    return NextResponse.json(summary, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error(
      "[GET /api/credits] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "We could not load your credits right now. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
