import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { z } from "zod";
import { deleteUserDataByClerkId } from "@/lib/account";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE", {
    message: "Type DELETE to confirm.",
  }),
});

export async function POST(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400, headers: NO_STORE }
    );
  }

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Type DELETE in all caps to confirm account deletion." },
      { status: 400, headers: NO_STORE }
    );
  }

  // Step (a): Delete all Portal database rows for this user in a single transaction.
  try {
    await deleteUserDataByClerkId(userId);
  } catch {
    return NextResponse.json(
      {
        error:
          "We could not delete your account data right now. Please try again.",
      },
      { status: 500, headers: NO_STORE }
    );
  }

  // Step (b): Delete the Clerk user via the Clerk backend API.
  try {
    const client = await clerkClient();
    await client.users.deleteUser(userId);
  } catch {
    return NextResponse.json(
      {
        ok: false,
        dbDeleted: true,
        clerkDeleteFailed: true,
        error:
          "Your Portal data has been removed, but we could not finish removing your sign-in account. Please try again. If you sign in again later, you will start with a fresh empty account.",
      },
      { status: 502, headers: NO_STORE }
    );
  }

  return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
}
