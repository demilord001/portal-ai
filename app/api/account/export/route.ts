import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  buildUserDataExport,
  checkAndIncrementExportRateLimit,
} from "@/lib/account";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function GET() {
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

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured yet." },
      { status: 503, headers: NO_STORE }
    );
  }

  try {
    const rateLimit = await checkAndIncrementExportRateLimit(userId);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "You have downloaded your data several times this hour. Please try again later.",
        },
        { status: 429, headers: NO_STORE }
      );
    }

    const payload = await buildUserDataExport(userId);
    const dateStamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="portal-data-${dateStamp}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "We could not prepare your data download right now. Please try again." },
      { status: 500, headers: NO_STORE }
    );
  }
}
