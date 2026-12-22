import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import {
  deleteAllConversationsForUser,
  listConversationsForUser,
} from "@/lib/conversations";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured } from "@/lib/env";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const assistantSchema = z.enum(["quill", "ledger", "lumen"]);

async function resolveDbUser() {
  if (!isClerkConfigured) {
    return { error: "Authentication is not configured.", status: 503 as const };
  }
  const { userId } = await auth();
  if (!userId) {
    return { error: "Please sign in first.", status: 401 as const };
  }
  if (!isDatabaseConfigured()) {
    return { error: "Database is not configured yet.", status: 503 as const };
  }
  const portalUser = await ensureDbUserForClerkUser(userId);
  return { portalUser };
}

export async function GET(request: Request) {
  const resolved = await resolveDbUser();
  if ("error" in resolved) {
    return NextResponse.json(
      { error: resolved.error },
      { status: resolved.status, headers: NO_STORE }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = assistantSchema.safeParse(searchParams.get("assistant"));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid assistant." },
      { status: 400, headers: NO_STORE }
    );
  }

  const rows = await listConversationsForUser(
    resolved.portalUser.id,
    parsed.data
  );

  return NextResponse.json(
    {
      conversations: rows.map((row) => ({
        id: row.id,
        assistant: row.assistant,
        title: row.title,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
    },
    { status: 200, headers: NO_STORE }
  );
}

export async function DELETE(request: Request) {
  const resolved = await resolveDbUser();
  if ("error" in resolved) {
    return NextResponse.json(
      { error: resolved.error },
      { status: resolved.status, headers: NO_STORE }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = assistantSchema.safeParse(searchParams.get("assistant"));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid assistant." },
      { status: 400, headers: NO_STORE }
    );
  }

  const deletedCount = await deleteAllConversationsForUser(
    resolved.portalUser.id,
    parsed.data
  );

  return NextResponse.json(
    { ok: true, deletedCount },
    { status: 200, headers: NO_STORE }
  );
}
