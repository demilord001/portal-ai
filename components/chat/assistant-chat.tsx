"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUp,
  Check,
  Copy,
  History,
  Languages,
  MessageSquarePlus,
  RotateCcw,
  Share2,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  SafeMarkdown,
  stripMarkdownForWhatsApp,
} from "@/components/chat/safe-markdown";
import { VoiceInputButton } from "@/components/chat/voice-input-button";
import { useCredits } from "@/components/dashboard/credits-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TOOL_COSTS } from "@/config/credits";
import { getAssistantBySlug } from "@/lib/assistants";
import { cn } from "@/lib/cn";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string | null;
  creditsCharged?: number;
}

interface ConversationListItem {
  id: string;
  title: string;
  updatedAt: string;
}

export interface AssistantChatProps {
  slug: "quill" | "ledger";
  initialPrompt?: string;
}

function estimatePromptCredits(
  slug: "quill" | "ledger",
  inputText: string
): number {
  if (slug === "quill") return TOOL_COSTS.text_general;
  const lower = inputText.toLowerCase();
  if (/\b(business plan|pitch deck|slide|investor deck)\b/.test(lower)) {
    return TOOL_COSTS.business_plan;
  }
  return TOOL_COSTS.marketing_strategy;
}

export function AssistantChat({
  slug,
  initialPrompt = "",
}: AssistantChatProps) {
  const assistant = getAssistantBySlug(slug);
  const { summary, loading: creditsLoading, retry: refreshCredits } =
    useCredits();

  const [conversationId, setConversationId] = React.useState<string | null>(
    null
  );
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState(initialPrompt);
  const [streaming, setStreaming] = React.useState(false);
  const [progressLabel, setProgressLabel] = React.useState<string>("");
  const [errorState, setErrorState] = React.useState<{
    message: string;
    lastPrompt: string;
    insufficient?: boolean;
    required?: number;
  } | null>(null);

  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [translateOpenId, setTranslateOpenId] = React.useState<string | null>(
    null
  );

  // Lazy-loaded history drawer state
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const [historyItems, setHistoryItems] = React.useState<
    ConversationListItem[] | null
  >(null);
  const [loadingConvId, setLoadingConvId] = React.useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = React.useState(false);

  const abortRef = React.useRef<AbortController | null>(null);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const localSeqRef = React.useRef(0);
  const autoScrollRef = React.useRef(true);
  const lastScrolledContentRef = React.useRef("");

  const isNearBottom = React.useCallback(() => {
    if (typeof window === "undefined") return true;
    const doc = document.documentElement;
    const distance =
      doc.scrollHeight - (window.scrollY + window.innerHeight);
    return distance < 160;
  }, []);

  React.useEffect(() => {
    const onScroll = () => {
      autoScrollRef.current = isNearBottom();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isNearBottom]);

  const lastMessageRole =
    messages.length > 0 ? messages[messages.length - 1]?.role : undefined;

  // Scroll to bottom when a new user message is added.
  React.useEffect(() => {
    if (messages.length === 0) return;
    if (lastMessageRole === "user" || (streaming && autoScrollRef.current)) {
      bottomRef.current?.scrollIntoView({ behavior: "auto", block: "end" });
    }
  }, [messages.length, lastMessageRole, streaming]);

  // Follow streamed tokens downward while the user stays near the bottom.
  // Intentionally does NOT scroll when streaming finishes so the page never jumps up.
  const lastMessageContent =
    messages.length > 0 ? messages[messages.length - 1]?.content ?? "" : "";

  React.useEffect(() => {
    if (!streaming) return;
    if (!autoScrollRef.current) return;
    if (lastMessageContent === lastScrolledContentRef.current) return;
    lastScrolledContentRef.current = lastMessageContent;
    bottomRef.current?.scrollIntoView({ behavior: "auto", block: "end" });
  }, [streaming, lastMessageContent]);

  const loadHistory = React.useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await fetch(`/api/conversations?assistant=${slug}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Could not load history.");
      }
      const data = (await res.json()) as {
        conversations: ConversationListItem[];
      };
      setHistoryItems(data.conversations);
    } catch {
      setHistoryError("Could not load saved chats. Please try again.");
    } finally {
      setHistoryLoading(false);
    }
  }, [slug]);

  const toggleHistory = () => {
    const next = !historyOpen;
    setHistoryOpen(next);
    if (next && historyItems === null) {
      void loadHistory();
    }
  };

  const openConversation = async (id: string) => {
    if (streaming) return;
    setLoadingConvId(id);
    setErrorState(null);
    try {
      const res = await fetch(`/api/conversations/${id}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Could not load chat.");
      }
      const data = (await res.json()) as {
        conversation: { id: string };
        messages: ChatMessage[];
      };
      setConversationId(data.conversation.id);
      setMessages(data.messages);
      setHistoryOpen(false);
    } catch {
      setHistoryError("Could not open that chat.");
    } finally {
      setLoadingConvId(null);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      setHistoryItems((prev) => (prev ? prev.filter((c) => c.id !== id) : prev));
      if (conversationId === id) {
        setConversationId(null);
        setMessages([]);
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleDeleteAll = async () => {
    try {
      const res = await fetch(`/api/conversations?assistant=${slug}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      setHistoryItems([]);
      setConversationId(null);
      setMessages([]);
      setConfirmDeleteAll(false);
    } catch {
      // Ignore transient error
    }
  };

  const handleNewChat = () => {
    if (streaming) {
      abortRef.current?.abort();
    }
    setConversationId(null);
    setMessages([]);
    setErrorState(null);
    setInput("");
    textareaRef.current?.focus();
  };

  const sendMessage = async (textToSend: string, explicitTask?: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || streaming) return;

    const estimatedCost = estimatePromptCredits(slug, trimmed);
    if (summary && summary.balance < estimatedCost) {
      setErrorState({
        message: "You do not have enough credits for this request.",
        lastPrompt: trimmed,
        insufficient: true,
        required: estimatedCost,
      });
      return;
    }

    setErrorState(null);
    setTranslateOpenId(null);
    setInput("");
    autoScrollRef.current = true;
    lastScrolledContentRef.current = "";
    setStreaming(true);
    setProgressLabel("Thinking...");

    localSeqRef.current += 1;
    const seq = localSeqRef.current;
    const userMsgId = `local-u-${seq}`;
    const assistantMsgId = `local-a-${seq}`;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: trimmed },
      { id: assistantMsgId, role: "assistant", content: "" },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assistant: slug,
          conversationId,
          message: trimmed,
          task: explicitTask,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
          message?: string;
          required?: number;
        };
        setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId && m.id !== userMsgId));
        setInput(trimmed);
        if (res.status === 402 || errData.error === "insufficient_credits") {
          setErrorState({
            message:
              errData.message ??
              "You do not have enough credits for this request.",
            lastPrompt: trimmed,
            insufficient: true,
            required: errData.required ?? estimatedCost,
          });
        } else {
          setErrorState({
            message:
              errData.error ??
              "We could not complete your request. Please try again.",
            lastPrompt: trimmed,
          });
        }
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("Stream unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trimEnd();
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const dataStr = line.slice(5).trim();
            if (!dataStr) continue;
            let payload: Record<string, unknown>;
            try {
              payload = JSON.parse(dataStr) as Record<string, unknown>;
            } catch {
              continue;
            }

            if (currentEvent === "status") {
              if (typeof payload.conversationId === "string") {
                setConversationId(payload.conversationId);
              }
              if (payload.state === "thinking") {
                setProgressLabel("Thinking...");
              } else if (payload.state === "writing") {
                setProgressLabel("Writing...");
              }
            } else if (currentEvent === "delta") {
              const deltaText =
                typeof payload.text === "string" ? payload.text : "";
              if (deltaText) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: m.content + deltaText }
                      : m
                  )
                );
              }
            } else if (currentEvent === "done") {
              if (typeof payload.conversationId === "string") {
                setConversationId(payload.conversationId);
              }
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        id:
                          typeof payload.messageId === "string"
                            ? payload.messageId
                            : m.id,
                        model:
                          typeof payload.model === "string"
                            ? payload.model
                            : null,
                        creditsCharged:
                          typeof payload.creditsCharged === "number"
                            ? payload.creditsCharged
                            : estimatedCost,
                      }
                    : m
                )
              );
              void refreshCredits();
              if (historyItems !== null) {
                void loadHistory();
              }
            } else if (currentEvent === "error") {
              const errMsg =
                typeof payload.error === "string"
                  ? payload.error
                  : "Generation failed. Your credits were refunded.";
              setMessages((prev) =>
                prev.filter((m) => m.id !== assistantMsgId || m.content.trim())
              );
              setErrorState({
                message: errMsg,
                lastPrompt: trimmed,
              });
              void refreshCredits();
            }
          }
        }
      }
    } catch (err) {
      const isAbort =
        err instanceof DOMException && err.name === "AbortError";
      setMessages((prev) =>
        prev.filter((m) => m.id !== assistantMsgId || m.content.trim())
      );
      setErrorState({
        message: isAbort
          ? "Generation stopped. Your credits were refunded."
          : "Connection lost. Your credits were refunded.",
        lastPrompt: trimmed,
      });
      void refreshCredits();
    } finally {
      abortRef.current = null;
      setStreaming(false);
      setProgressLabel("");
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const findPrecedingUserPrompt = (assistantIndex: number): string => {
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i]?.role === "user") {
        return messages[i].content;
      }
    }
    return "";
  };

  if (!assistant) return null;

  const Icon = assistant.icon;
  const estimatedCost = estimatePromptCredits(slug, input);
  const hasInsufficientBalance =
    !creditsLoading && summary !== null && summary.balance < estimatedCost;

  const commonRefineButtons = [
    { label: "Shorter", prompt: "Make that shorter and tighter." },
    { label: "More formal", prompt: "Rewrite that in a more formal tone." },
    { label: "Friendlier", prompt: "Rewrite that in a warmer, friendlier tone." },
  ];

  const assistantRefineButtons =
    slug === "quill"
      ? [
          {
            label: "Make it a WhatsApp message",
            prompt:
              "Turn that into a short WhatsApp message with short paragraphs and no markdown symbols.",
          },
        ]
      : [
          {
            label: "Add financial detail",
            prompt: "Add clearer financial detail and stated assumptions.",
          },
          {
            label: "Turn into a one-page summary",
            prompt: "Turn that into a crisp one-page summary.",
          },
          {
            label: "More persuasive",
            prompt: "Make that more persuasive while keeping all facts accurate.",
          },
        ];

  return (
    <div className="relative flex flex-1 flex-col justify-between gap-4">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
            aria-hidden="true"
          >
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-[22px] leading-[1.2] font-bold tracking-[-0.02em] text-ink sm:text-[26px]">
              {assistant.name}
            </h1>
            <p className="text-xs text-muted sm:text-sm">{assistant.promise}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={toggleHistory}
            aria-expanded={historyOpen}
            aria-controls="chat-history-panel"
          >
            <History className="size-4" aria-hidden="true" />
            <span>History</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleNewChat}
          >
            <MessageSquarePlus className="size-4" aria-hidden="true" />
            <span>New chat</span>
          </Button>
        </div>
      </header>

      {/* Lazy-loaded History Drawer */}
      {historyOpen ? (
        <Card
          id="chat-history-panel"
          className="gap-3 border-line bg-surface p-4"
          aria-label="Conversation history"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">
              Saved {assistant.shortName} chats
            </h2>
            <div className="flex items-center gap-2">
              {historyItems && historyItems.length > 0 ? (
                confirmDeleteAll ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={handleDeleteAll}
                    >
                      Confirm delete all
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteAll(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDeleteAll(true)}
                  >
                    Delete all
                  </Button>
                )
              ) : null}
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close history"
                className="inline-flex size-8 items-center justify-center rounded-[10px] text-muted hover:bg-bg hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {historyLoading ? (
            <div className="space-y-2" aria-busy="true">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : historyError ? (
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <span>{historyError}</span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void loadHistory()}
              >
                Retry
              </Button>
            </div>
          ) : !historyItems || historyItems.length === 0 ? (
            <p className="text-xs text-muted">
              No saved chats yet. Your first conversation will appear here.
            </p>
          ) : (
            <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
              {historyItems.map((item) => (
                <li
                  key={item.id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-[12px] border px-3 py-2",
                    conversationId === item.id
                      ? "border-green bg-tint"
                      : "border-line bg-bg"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => void openConversation(item.id)}
                    disabled={loadingConvId === item.id}
                    className="min-w-0 flex-1 truncate text-left text-xs font-medium text-ink hover:text-green focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                  >
                    {loadingConvId === item.id ? "Opening..." : item.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteConversation(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-[8px] text-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {/* Conversation area */}
      <section
        aria-label={`${assistant.name} conversation`}
        className="flex flex-1 flex-col gap-4 py-2"
      >
        {messages.length === 0 ? (
          <Card className="mx-auto my-auto w-full max-w-2xl gap-5 p-5 sm:p-6">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-base font-semibold text-ink">
                Start with {assistant.name}
              </h2>
              <p className="text-sm leading-[1.55] text-muted">
                {assistant.description}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                Starter prompts
              </span>
              <div className="flex flex-wrap gap-2">
                {assistant.starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      setInput(prompt);
                      textareaRef.current?.focus();
                    }}
                    className="portal-press inline-flex min-h-10 cursor-pointer items-center rounded-[12px] border border-line bg-bg px-3.5 py-2 text-left text-sm font-medium text-ink transition-colors hover:border-green/50 hover:bg-tint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLast = idx === messages.length - 1;
              const isStreamingThis = streaming && isLast && !isUser;
              const waText = encodeURIComponent(
                stripMarkdownForWhatsApp(msg.content)
              );

              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[88%] rounded-[16px] border border-green/25 bg-tint px-4 py-3 text-sm leading-[1.55] whitespace-pre-wrap text-ink sm:max-w-[75%]">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex flex-col gap-2">
                  <Card className="gap-3 p-4 sm:p-5">
                    {msg.content ? (
                      <SafeMarkdown content={msg.content} />
                    ) : isStreamingThis ? (
                      <div className="space-y-2" aria-busy="true">
                        <p className="text-xs font-medium text-muted">
                          {progressLabel || "Thinking..."}
                        </p>
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    ) : null}

                    {isStreamingThis && msg.content ? (
                      <p className="text-xs text-muted">
                        {progressLabel || "Writing..."}
                      </p>
                    ) : null}

                    {!isStreamingThis && msg.content ? (
                      <div className="flex flex-col gap-2 border-t border-line pt-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.content)}
                            className="inline-flex min-h-8 items-center gap-1.5 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="size-3.5 text-green" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="size-3.5" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          <a
                            href={`https://wa.me/?text=${waText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-8 items-center gap-1.5 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                          >
                            <Share2 className="size-3.5" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>

                          {commonRefineButtons.map((btn) => (
                            <button
                              key={btn.label}
                              type="button"
                              disabled={streaming}
                              onClick={() => void sendMessage(btn.prompt)}
                              className="inline-flex min-h-8 items-center rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:border-green/50 hover:bg-tint disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                            >
                              {btn.label}
                            </button>
                          ))}

                          <button
                            type="button"
                            disabled={streaming}
                            onClick={() => {
                              const prevPrompt = findPrecedingUserPrompt(idx);
                              if (prevPrompt) {
                                void sendMessage(prevPrompt);
                              }
                            }}
                            className="inline-flex min-h-8 items-center gap-1 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:border-green/50 hover:bg-tint disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                          >
                            <RotateCcw className="size-3" aria-hidden="true" />
                            <span>Try again</span>
                          </button>

                          {assistantRefineButtons.map((btn) => (
                            <button
                              key={btn.label}
                              type="button"
                              disabled={streaming}
                              onClick={() => void sendMessage(btn.prompt)}
                              className="inline-flex min-h-8 items-center rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:border-green/50 hover:bg-tint disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                            >
                              {btn.label}
                            </button>
                          ))}

                          {slug === "quill" ? (
                            <button
                              type="button"
                              disabled={streaming}
                              onClick={() =>
                                setTranslateOpenId((curr) =>
                                  curr === msg.id ? null : msg.id
                                )
                              }
                              aria-expanded={translateOpenId === msg.id}
                              className="inline-flex min-h-8 items-center gap-1 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:border-green/50 hover:bg-tint disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                            >
                              <Languages className="size-3.5" aria-hidden="true" />
                              <span>Translate</span>
                            </button>
                          ) : null}
                        </div>

                        {slug === "quill" && translateOpenId === msg.id ? (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-xs text-muted">
                              Translate to:
                            </span>
                            {(["Yoruba", "Igbo", "Hausa"] as const).map(
                              (lang) => (
                                <button
                                  key={lang}
                                  type="button"
                                  disabled={streaming}
                                  onClick={() =>
                                    void sendMessage(
                                      `Translate that into ${lang}, keeping meaning, tone, and diacritics where possible.`,
                                      "translator"
                                    )
                                  }
                                  className="inline-flex min-h-8 items-center rounded-[10px] border border-green/40 bg-tint px-2.5 text-xs font-semibold text-ink hover:bg-green hover:text-green-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                                >
                                  {lang}
                                </button>
                              )
                            )}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </Card>
                </div>
              );
            })}
          </div>
        )}

        {/* Friendly insufficient balance card or error state */}
        {errorState ? (
          errorState.insufficient ? (
            <Card className="flex flex-col gap-3 border-green/35 bg-tint p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-ink">
                  Not enough credits
                </p>
                <p className="text-xs text-muted">
                  This request needs {errorState.required ?? estimatedCost}{" "}
                  credits. Check your plan options to get more credits.
                </p>
              </div>
              <Link
                href="/app/upgrade"
                className="portal-press inline-flex min-h-9 shrink-0 items-center justify-center rounded-[12px] bg-green px-3.5 text-xs font-semibold text-green-ink hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
              >
                View plans
              </Link>
            </Card>
          ) : (
            <Card className="flex flex-col gap-2.5 border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-ink sm:text-sm">{errorState.message}</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void sendMessage(errorState.lastPrompt)}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </Card>
          )
        ) : null}

        <div ref={bottomRef} />
      </section>

      {/* Composer */}
      <div className="sticky bottom-0 z-10 bg-bg pt-2 pb-[env(safe-area-inset-bottom)]">
        {hasInsufficientBalance && !errorState?.insufficient ? (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-[12px] border border-green/35 bg-tint px-3 py-2 text-xs text-ink">
            <span>
              Low credits ({summary?.balance ?? 0} left; this needs{" "}
              {estimatedCost}).
            </span>
            <Link
              href="/app/upgrade"
              className="font-semibold text-green underline underline-offset-2"
            >
              Plans
            </Link>
          </div>
        ) : null}

        <div className="rounded-[16px] border border-line bg-surface p-3">
          <div className="flex items-end gap-2">
            <VoiceInputButton
              disabled={streaming}
              onTranscript={(text) =>
                setInput((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
              }
            />
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (!streaming && input.trim()) {
                    void sendMessage(input);
                  }
                }
              }}
              aria-label={`Message ${assistant.name}`}
              placeholder={`Ask ${assistant.name} anything...`}
              disabled={streaming}
              className="max-h-40 min-h-[44px] flex-1 resize-y bg-transparent px-2 py-1.5 text-sm text-ink placeholder:text-muted focus:outline-none sm:text-base"
            />

            {streaming ? (
              <button
                type="button"
                onClick={handleStop}
                aria-label="Stop generating"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line bg-bg text-ink hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
              >
                <Square className="size-4 fill-current" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void sendMessage(input)}
                disabled={!input.trim()}
                aria-label="Send message"
                className="portal-press inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-green text-green-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
              >
                <ArrowUp className="size-[18px]" strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
            <div className="flex items-center gap-2">
              <Badge variant="neutral" className="tabular-nums">
                {estimatedCost} credits
              </Badge>
              <span className="text-[11px] text-muted">
                Failed runs cost nothing
              </span>
            </div>
            <span className="text-[11px] text-muted">
              Enter to send, Shift+Enter for new line
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
