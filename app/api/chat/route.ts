import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import {
  AI_MAX_CONVERSATION_HISTORY_MESSAGES,
  getToolLimits,
} from "@/config/ai-limits";
import { TOOL_COSTS, type ToolCostKey } from "@/config/credits";
import { routeModelTier } from "@/config/models";
import { formatBrandProfileContext } from "@/lib/ai/context";
import {
  AiError,
  normalizeChatHistory,
  streamText,
  type ChatTurnMessage,
} from "@/lib/ai/generate";
import {
  checkAndIncrementGlobalDailyCap,
  checkAndIncrementUserHourlyLimit,
} from "@/lib/ai/limits";
import { isClerkConfigured } from "@/lib/clerk";
import {
  appendMessageToConversation,
  createConversationForUser,
  getConversationForUser,
} from "@/lib/conversations";
import {
  chargeCredits,
  getBalance,
  grantMonthlyCredits,
  refundCredits,
} from "@/lib/credits";
import { isDatabaseConfigured } from "@/lib/env";
import { getUserProfile } from "@/lib/profile";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";
import {
  QUILL_PORTAL_RULES,
  QUILL_SYSTEM_PROMPT,
  inferQuillTask,
} from "@/prompts/quill";
import {
  LEDGER_PORTAL_RULES,
  LEDGER_SYSTEM_PROMPT,
  inferLedgerTask,
} from "@/prompts/ledger";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" } as const;

const chatRequestSchema = z.object({
  assistant: z.enum(["quill", "ledger"]),
  conversationId: z.string().uuid().optional().nullable(),
  message: z.string().trim().min(1, "Please enter a message."),
  task: z.string().trim().optional(),
});

function resolveAssistantPromptAndTask(
  assistant: "quill" | "ledger",
  message: string,
  explicitTask?: string
): { systemPrompt: string; task: ToolCostKey } {
  if (assistant === "ledger") {
    const task: ToolCostKey =
      explicitTask && explicitTask in TOOL_COSTS
        ? (explicitTask as ToolCostKey)
        : inferLedgerTask(message);
    return {
      systemPrompt: `${LEDGER_SYSTEM_PROMPT}\n${LEDGER_PORTAL_RULES}`,
      task,
    };
  }

  const task: ToolCostKey =
    explicitTask && explicitTask in TOOL_COSTS
      ? (explicitTask as ToolCostKey)
      : inferQuillTask(message);

  return {
    systemPrompt: `${QUILL_SYSTEM_PROMPT}\n${QUILL_PORTAL_RULES}`,
    task,
  };
}

function encodeSseEvent(event: string, data: unknown): Uint8Array {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  return new TextEncoder().encode(payload);
}

export async function POST(request: Request) {
  if (!isClerkConfigured) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 503, headers: NO_STORE }
    );
  }

  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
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

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: NO_STORE }
    );
  }

  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400, headers: NO_STORE }
    );
  }

  const { assistant, conversationId: requestedConvId, message, task: explicitTask } =
    parsed.data;

  const { systemPrompt: baseSystemPrompt, task } =
    resolveAssistantPromptAndTask(assistant, message, explicitTask);
  const limits = getToolLimits(task);

  if (message.length > limits.maxInputChars) {
    return NextResponse.json(
      {
        error: `Your message is too long (${message.length.toLocaleString()} characters). Please keep it under ${limits.maxInputChars.toLocaleString()} characters.`,
      },
      { status: 400, headers: NO_STORE }
    );
  }

  const portalUser = await ensureDbUserForClerkUser(clerkUserId);
  await grantMonthlyCredits(portalUser.id);

  // Per-user hourly rate limit (30 req/hr)
  const userRate = await checkAndIncrementUserHourlyLimit(clerkUserId);
  if (!userRate.allowed) {
    return NextResponse.json(
      { error: userRate.message },
      { status: 429, headers: NO_STORE }
    );
  }

  // Verify conversation ownership if continuing an existing conversation
  let existingHistory: ChatTurnMessage[] = [];
  let activeConversationId: string | null = requestedConvId ?? null;
  if (activeConversationId) {
    const existing = await getConversationForUser(
      portalUser.id,
      activeConversationId
    );
    if (!existing || existing.conversation.assistant !== assistant) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404, headers: NO_STORE }
      );
    }
    existingHistory = existing.messages
      .slice(-AI_MAX_CONVERSATION_HISTORY_MESSAGES)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));
  }

  // Charge credits before running
  const creditCost = TOOL_COSTS[task];
  const referenceId = `chat:${assistant}:${randomUUID()}`;
  const chargeResult = await chargeCredits(portalUser.id, creditCost, {
    assistant,
    tool: task,
    referenceId,
  });

  if (!chargeResult.ok) {
    return NextResponse.json(
      {
        error: "insufficient_credits",
        message: "You do not have enough credits for this request.",
        balance: chargeResult.balance,
        required: creditCost,
      },
      { status: 402, headers: NO_STORE }
    );
  }

  // Global daily cap check (refunds charged credits if exceeded)
  const globalCap = await checkAndIncrementGlobalDailyCap();
  if (!globalCap.allowed) {
    await refundCredits(portalUser.id, referenceId);
    return NextResponse.json(
      { error: globalCap.message, refunded: true },
      { status: 503, headers: NO_STORE }
    );
  }

  // Load saved brand profile
  const profile = await getUserProfile(clerkUserId);
  const brandContext = formatBrandProfileContext(profile.brandProfile);
  const fullSystemPrompt = brandContext
    ? `${baseSystemPrompt}\n\n${brandContext}`
    : baseSystemPrompt;

  const tier = routeModelTier(task);
  const turnMessages: ChatTurnMessage[] = normalizeChatHistory([
    ...existingHistory,
    { role: "user", content: message },
  ]);

  // Create conversation lazily if needed (only after passing all pre-checks)
  if (!activeConversationId) {
    const created = await createConversationForUser(
      portalUser.id,
      assistant,
      message
    );
    activeConversationId = created.id;
  }

  await appendMessageToConversation({
    conversationId: activeConversationId,
    role: "user",
    content: message,
  });

  const abortController = new AbortController();
  const onRequestAbort = () => abortController.abort();
  request.signal.addEventListener("abort", onRequestAbort, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let fullText = "";
      let usedModel = "";
      let refunded = false;

      const safeRefund = async () => {
        if (refunded) return;
        refunded = true;
        try {
          await refundCredits(portalUser.id, referenceId);
        } catch {
          // Best effort
        }
      };

      try {
        controller.enqueue(
          encodeSseEvent("status", {
            state: "thinking",
            conversationId: activeConversationId,
            cost: creditCost,
          })
        );

        const aiStream = await streamText({
          tier,
          systemPrompt: fullSystemPrompt,
          messages: turnMessages,
          maxOutputTokens: limits.maxOutputTokens,
          signal: abortController.signal,
        });

        usedModel = aiStream.model;
        controller.enqueue(
          encodeSseEvent("status", {
            state: "writing",
            conversationId: activeConversationId,
            model: usedModel,
          })
        );

        for await (const delta of aiStream.stream) {
          fullText += delta;
          controller.enqueue(encodeSseEvent("delta", { text: delta }));
        }

        if (!fullText.trim()) {
          throw new AiError(
            "provider_error",
            "The assistant returned an empty response. Your credits have been refunded.",
            true
          );
        }

        const savedAssistantMsg = await appendMessageToConversation({
          conversationId: activeConversationId!,
          role: "assistant",
          content: fullText,
          model: usedModel,
          creditsCharged: creditCost,
        });

        const updatedBalance = await getBalance(portalUser.id);
        controller.enqueue(
          encodeSseEvent("done", {
            conversationId: activeConversationId,
            messageId: savedAssistantMsg.id,
            model: usedModel,
            creditsCharged: creditCost,
            balance: updatedBalance,
          })
        );
      } catch (err) {
        await safeRefund();
        const updatedBalance = await getBalance(portalUser.id).catch(
          () => chargeResult.balance
        );
        const mapped =
          err instanceof AiError
            ? err
            : new AiError(
                "provider_error",
                "Something went wrong. Your credits have been refunded.",
                true
              );

        controller.enqueue(
          encodeSseEvent("error", {
            code: mapped.code,
            error:
              mapped.code === "aborted"
                ? "Generation stopped. Your credits have been refunded."
                : mapped.message,
            refunded: true,
            balance: updatedBalance,
            conversationId: activeConversationId,
          })
        );
      } finally {
        request.signal.removeEventListener("abort", onRequestAbort);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
