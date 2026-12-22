import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import {
  deleteConversationForUser,
  getConversationForUser,
} from "@/lib/conversations";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured } from "@/lib/env";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const idSchema = z.string().uuid();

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

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const resolved = await resolveDbUser();
  if ("error" in resolved) {
    return NextResponse.json(
      { error: resolved.error },
      { status: resolved.status, headers: NO_STORE }
    );
  }

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404, headers: NO_STORE }
    );
  }

  const data = await getConversationForUser(
    resolved.portalUser.id,
    parsedId.data
  );
  if (!data) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    {
      conversation: {
        id: data.conversation.id,
        assistant: data.conversation.assistant,
        title: data.conversation.title,
        createdAt: data.conversation.createdAt.toISOString(),
        updatedAt: data.conversation.updatedAt.toISOString(),
      },
      messages: data.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        model: m.model,
        creditsCharged: m.creditsCharged,
        createdAt: m.createdAt.toISOString(),
      })),
      assets: data.assets.map((a) => ({
        id: a.id,
        kind: a.kind,
        url: a.url,
        mime: a.mime,
        width: a.width,
        height: a.height,
        createdAt: a.createdAt.toISOString(),
      })),
    },
    { status: 200, headers: NO_STORE }
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const resolved = await resolveDbUser();
  if ("error" in resolved) {
    return NextResponse.json(
      { error: resolved.error },
      { status: resolved.status, headers: NO_STORE }
    );
  }

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404, headers: NO_STORE }
    );
  }

  const deleted = await deleteConversationForUser(
    resolved.portalUser.id,
    parsedId.data
  );

  if (!deleted) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404, headers: NO_STORE }
    );
  }

  return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
}
