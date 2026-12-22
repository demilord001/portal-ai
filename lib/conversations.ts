import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import {
  assets,
  conversations,
  getDb,
  messages,
  type AssetRow,
  type ConversationRow,
  type MessageRow,
} from "@/db";
import type { AssistantId } from "@/lib/onboarding-schema";
import { deleteStoredFiles } from "@/lib/storage";

export function buildConversationTitle(message: string): string {
  const cleaned = message.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New chat";
  if (cleaned.length <= 60) return cleaned;
  return `${cleaned.slice(0, 57)}...`;
}

export async function listConversationsForUser(
  dbUserId: string,
  assistant: AssistantId,
  limit = 40
): Promise<ConversationRow[]> {
  const db = getDb();
  return db
    .select()
    .from(conversations)
    .where(
      and(
        eq(conversations.userId, dbUserId),
        eq(conversations.assistant, assistant)
      )
    )
    .orderBy(desc(conversations.updatedAt))
    .limit(limit);
}

export async function getConversationForUser(
  dbUserId: string,
  conversationId: string
): Promise<{
  conversation: ConversationRow;
  messages: MessageRow[];
  assets: AssetRow[];
} | null> {
  const db = getDb();

  const [conversation] = await db
    .select()
    .from(conversations)
    .where(
      and(
        eq(conversations.id, conversationId),
        eq(conversations.userId, dbUserId)
      )
    )
    .limit(1);

  if (!conversation) return null;

  const [msgRows, assetRows] = await Promise.all([
    db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversation.id))
      .orderBy(asc(messages.createdAt)),
    db
      .select()
      .from(assets)
      .where(
        and(
          eq(assets.userId, dbUserId),
          eq(assets.conversationId, conversation.id)
        )
      )
      .orderBy(asc(assets.createdAt)),
  ]);

  return {
    conversation,
    messages: msgRows,
    assets: assetRows,
  };
}

export async function createConversationForUser(
  dbUserId: string,
  assistant: AssistantId,
  title: string
): Promise<ConversationRow> {
  const db = getDb();
  const [created] = await db
    .insert(conversations)
    .values({
      userId: dbUserId,
      assistant,
      title: buildConversationTitle(title),
    })
    .returning();

  return created!;
}

export async function appendMessageToConversation(params: {
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  model?: string | null;
  creditsCharged?: number;
}): Promise<MessageRow> {
  const db = getDb();
  const [msg] = await db
    .insert(messages)
    .values({
      conversationId: params.conversationId,
      role: params.role,
      content: params.content,
      model: params.model ?? null,
      creditsCharged: params.creditsCharged ?? 0,
    })
    .returning();

  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, params.conversationId));

  return msg!;
}

export async function deleteConversationForUser(
  dbUserId: string,
  conversationId: string
): Promise<boolean> {
  const db = getDb();

  const [existing] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(
      and(
        eq(conversations.id, conversationId),
        eq(conversations.userId, dbUserId)
      )
    )
    .limit(1);

  if (!existing) return false;

  const assetRows = await db
    .select({ url: assets.url, storageKey: assets.storageKey })
    .from(assets)
    .where(
      and(
        eq(assets.userId, dbUserId),
        eq(assets.conversationId, conversationId)
      )
    );

  await db
    .delete(conversations)
    .where(
      and(
        eq(conversations.id, conversationId),
        eq(conversations.userId, dbUserId)
      )
    );

  await deleteStoredFiles(assetRows.map((a) => a.url || a.storageKey));
  return true;
}

export async function deleteAllConversationsForUser(
  dbUserId: string,
  assistant: AssistantId
): Promise<number> {
  const db = getDb();

  const convRows = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(
      and(
        eq(conversations.userId, dbUserId),
        eq(conversations.assistant, assistant)
      )
    );

  if (convRows.length === 0) return 0;

  const convIds = convRows.map((c) => c.id);
  const assetRows = await db
    .select({ url: assets.url, storageKey: assets.storageKey })
    .from(assets)
    .where(
      and(
        eq(assets.userId, dbUserId),
        inArray(assets.conversationId, convIds)
      )
    );

  await db
    .delete(conversations)
    .where(
      and(
        eq(conversations.userId, dbUserId),
        eq(conversations.assistant, assistant)
      )
    );

  await deleteStoredFiles(assetRows.map((a) => a.url || a.storageKey));
  return convRows.length;
}
