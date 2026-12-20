import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { brandProfileSchema } from "@/lib/onboarding-schema";
import { saveBrandProfile } from "@/lib/profile";

export async function POST(request: Request) {
  if (!isClerkConfigured) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 503 }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = brandProfileSchema.safeParse(rawBody);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path[0];
      if (typeof pathKey === "string" && !fieldErrors[pathKey]) {
        fieldErrors[pathKey] = issue.message;
      }
    }

    return NextResponse.json(
      {
        error: "Please check the highlighted details and try again.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    await saveBrandProfile(userId, parsed.data);
    return NextResponse.json({ ok: true, brandProfile: parsed.data });
  } catch {
    return NextResponse.json(
      { error: "We could not save your brand profile right now. Please try again." },
      { status: 500 }
    );
  }
}
