"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUp,
  Download,
  History,
  ImagePlus,
  Images,
  MessageSquarePlus,
  RotateCcw,
  Share2,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { SafeMarkdown } from "@/components/chat/safe-markdown";
import { VoiceInputButton } from "@/components/chat/voice-input-button";
import { useCredits } from "@/components/dashboard/credits-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TOOL_COSTS } from "@/config/credits";
import { getAssistantBySlug } from "@/lib/assistants";
import { cn } from "@/lib/cn";
import type { AspectRatioOption } from "@/prompts/lumen";

interface LumenImageInfo {
  id: string;
  url: string;
  thumbnailUrl?: string;
  mime?: string;
  width?: number | null;
  height?: number | null;
  createdAt?: string;
}

interface LumenMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  image?: LumenImageInfo | null;
}

interface ConversationListItem {
  id: string;
  title: string;
  updatedAt: string;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ASPECT_OPTIONS: Array<{ value: AspectRatioOption; label: string }> = [
  { value: "1:1", label: "1:1 Square" },
  { value: "9:16", label: "9:16 Story" },
  { value: "16:9", label: "16:9 Wide" },
];

async function resizeImageInBrowser(
  file: File,
  maxDim = 1536
): Promise<{ file: File; previewUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image."));
      el.src = objectUrl;
    });

    const { naturalWidth: w, naturalHeight: h } = img;
    if (w <= maxDim && h <= maxDim) {
      return { file, previewUrl: objectUrl };
    }

    const scale = maxDim / Math.max(w, h);
    const targetW = Math.round(w * scale);
    const targetH = Math.round(h * scale);
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { file, previewUrl: objectUrl };

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const targetMime = file.type === "image/png" ? "image/png" : "image/webp";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetMime, 0.88)
    );

    if (!blob) return { file, previewUrl: objectUrl };
    const resizedFile = new File([blob], file.name, { type: targetMime });
    const previewUrl = URL.createObjectURL(resizedFile);
    URL.revokeObjectURL(objectUrl);
    return { file: resizedFile, previewUrl };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export function LumenChat({ initialPrompt = "" }: { initialPrompt?: string }) {
  const assistant = getAssistantBySlug("lumen");
  const { summary, loading: creditsLoading, retry: refreshCredits } =
    useCredits();

  const [conversationId, setConversationId] = React.useState<string | null>(
    null
  );
  const [messages, setMessages] = React.useState<LumenMessage[]>([]);
  const [input, setInput] = React.useState(initialPrompt);
  const [aspectRatio, setAspectRatio] =
    React.useState<AspectRatioOption>("1:1");
  const [generating, setGenerating] = React.useState(false);

  const [uploadState, setUploadState] = React.useState<{
    file: File;
    previewUrl: string;
    name: string;
  } | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  const [errorState, setErrorState] = React.useState<{
    message: string;
    lastPrompt: string;
    insufficient?: boolean;
  } | null>(null);

  // Lazy history
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [historyItems, setHistoryItems] = React.useState<
    ConversationListItem[] | null
  >(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = React.useState(false);

  // Lazy gallery
  const [galleryOpen, setGalleryOpen] = React.useState(false);
  const [galleryLoading, setGalleryLoading] = React.useState(false);
  const [galleryImages, setGalleryImages] = React.useState<
    LumenImageInfo[] | null
  >(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);
  const localSeqRef = React.useRef(0);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, generating]);

  const loadHistory = React.useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/conversations?assistant=lumen", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        conversations: ConversationListItem[];
      };
      setHistoryItems(data.conversations);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const loadGallery = React.useCallback(async () => {
    setGalleryLoading(true);
    try {
      const res = await fetch("/api/assets?limit=24", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { images: LumenImageInfo[] };
      setGalleryImages(data.images);
    } finally {
      setGalleryLoading(false);
    }
  }, []);

  const openConversation = async (id: string) => {
    if (generating) return;
    const res = await fetch(`/api/conversations/${id}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      conversation: { id: string };
      messages: Array<{ id: string; role: "user" | "assistant"; content: string }>;
      assets: Array<LumenImageInfo & { kind: string }>;
    };

    const imageAssets = data.assets.filter((a) => a.kind === "image");
    let imgIdx = 0;
    const hydrated: LumenMessage[] = data.messages.map((m) => {
      if (m.role === "assistant" && imgIdx < imageAssets.length) {
        const asset = imageAssets[imgIdx++];
        return { ...m, image: asset };
      }
      return m;
    });

    setConversationId(data.conversation.id);
    setMessages(hydrated);
    setHistoryOpen(false);
  };

  const handleDeleteConversation = async (id: string) => {
    const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setHistoryItems((prev) => (prev ? prev.filter((c) => c.id !== id) : prev));
    if (conversationId === id) {
      setConversationId(null);
      setMessages([]);
    }
    if (galleryImages !== null) void loadGallery();
  };

  const handleDeleteAll = async () => {
    const res = await fetch("/api/conversations?assistant=lumen", {
      method: "DELETE",
    });
    if (!res.ok) return;
    setHistoryItems([]);
    setConversationId(null);
    setMessages([]);
    setConfirmDeleteAll(false);
    if (galleryImages !== null) void loadGallery();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_MIMES.has(file.type)) {
      setUploadError("Please choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError("Image must be 5 MB or smaller.");
      return;
    }

    try {
      const resized = await resizeImageInBrowser(file, 1536);
      setUploadState((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return {
          file: resized.file,
          previewUrl: resized.previewUrl,
          name: file.name,
        };
      });
    } catch {
      setUploadError("Could not process that image.");
    }
  };

  const clearUpload = () => {
    setUploadState((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  };

  const handleNewChat = () => {
    if (generating) abortRef.current?.abort();
    setConversationId(null);
    setMessages([]);
    setErrorState(null);
    setInput("");
    clearUpload();
    textareaRef.current?.focus();
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || generating) return;

    const cost = TOOL_COSTS.picture_creator;
    if (summary && summary.balance < cost) {
      setErrorState({
        message: "You do not have enough credits to create an image.",
        lastPrompt: trimmed,
        insufficient: true,
      });
      return;
    }

    setErrorState(null);
    setInput("");
    setGenerating(true);

    localSeqRef.current += 1;
    const seq = localSeqRef.current;
    const userMsgId = `lumen-u-${seq}`;
    const assistantMsgId = `lumen-a-${seq}`;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: trimmed },
      { id: assistantMsgId, role: "assistant", content: "" },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let res: Response;
      if (uploadState) {
        const form = new FormData();
        form.append("message", trimmed);
        form.append("aspectRatio", aspectRatio);
        if (conversationId) form.append("conversationId", conversationId);
        form.append("image", uploadState.file);
        res = await fetch("/api/lumen", {
          method: "POST",
          body: form,
          signal: controller.signal,
        });
      } else {
        res = await fetch("/api/lumen", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            conversationId,
            aspectRatio,
          }),
          signal: controller.signal,
        });
      }

      const data = (await res.json().catch(() => ({}))) as {
        conversationId?: string;
        messageId?: string;
        reply?: string;
        image?: LumenImageInfo | null;
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        setMessages((prev) =>
          prev.filter((m) => m.id !== assistantMsgId && m.id !== userMsgId)
        );
        setInput(trimmed);
        setErrorState({
          message:
            data.message ??
            data.error ??
            "Could not create that image. Your credits were refunded.",
          lastPrompt: trimmed,
          insufficient:
            res.status === 402 || data.error === "insufficient_credits",
        });
        void refreshCredits();
        return;
      }

      if (data.conversationId) setConversationId(data.conversationId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                id: data.messageId ?? m.id,
                content: data.reply ?? "Here is your image.",
                image: data.image ?? null,
              }
            : m
        )
      );
      clearUpload();
      void refreshCredits();
      if (historyItems !== null) void loadHistory();
      if (galleryImages !== null && data.image) void loadGallery();
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      setMessages((prev) =>
        prev.filter((m) => m.id !== assistantMsgId && m.id !== userMsgId)
      );
      setErrorState({
        message: isAbort
          ? "Image generation stopped. Your credits were refunded."
          : "Connection lost. Your credits were refunded.",
        lastPrompt: trimmed,
      });
      void refreshCredits();
    } finally {
      abortRef.current = null;
      setGenerating(false);
    }
  };

  if (!assistant) return null;
  const Icon = assistant.icon;
  const cost = TOOL_COSTS.picture_creator;
  const hasLowCredits =
    !creditsLoading && summary !== null && summary.balance < cost;

  const refineOptions = [
    { label: "More minimal", prompt: "Make that design more minimal and clean." },
    { label: "Change colours", prompt: "Create a fresh colour variation of that." },
    { label: "Different style", prompt: "Try a different visual style for that." },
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

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              const next = !galleryOpen;
              setGalleryOpen(next);
              setHistoryOpen(false);
              if (next && galleryImages === null) void loadGallery();
            }}
            aria-expanded={galleryOpen}
          >
            <Images className="size-4" aria-hidden="true" />
            <span>Gallery</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              const next = !historyOpen;
              setHistoryOpen(next);
              setGalleryOpen(false);
              if (next && historyItems === null) void loadHistory();
            }}
            aria-expanded={historyOpen}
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

      {/* Gallery drawer */}
      {galleryOpen ? (
        <Card className="gap-3 p-4" aria-label="Recent images gallery">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Recent images</h2>
            <button
              type="button"
              onClick={() => setGalleryOpen(false)}
              aria-label="Close gallery"
              className="inline-flex size-8 items-center justify-center rounded-[10px] text-muted hover:bg-bg hover:text-ink"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {galleryLoading ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Skeleton className="aspect-square w-full rounded-[12px]" />
              <Skeleton className="aspect-square w-full rounded-[12px]" />
              <Skeleton className="aspect-square w-full rounded-[12px]" />
              <Skeleton className="aspect-square w-full rounded-[12px]" />
            </div>
          ) : !galleryImages || galleryImages.length === 0 ? (
            <p className="text-xs text-muted">
              No generated images yet. Images you create will appear here.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {galleryImages.map((img) => (
                <div
                  key={img.id}
                  className="group overflow-hidden rounded-[12px] border border-line bg-bg"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.thumbnailUrl ?? img.url}
                    alt="Generated by Lumen"
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                    <a
                      href={`/api/assets/${img.id}/download?format=png`}
                      className="text-[11px] font-medium text-ink hover:text-green"
                    >
                      PNG
                    </a>
                    <a
                      href={`/api/assets/${img.id}/download?format=jpg`}
                      className="text-[11px] font-medium text-ink hover:text-green"
                    >
                      JPG
                    </a>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(img.url)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-medium text-green hover:underline"
                    >
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* History drawer */}
      {historyOpen ? (
        <Card className="gap-3 p-4" aria-label="Conversation history">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Saved Lumen chats</h2>
            <div className="flex items-center gap-2">
              {historyItems && historyItems.length > 0 ? (
                confirmDeleteAll ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => void handleDeleteAll()}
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
                className="inline-flex size-8 items-center justify-center rounded-[10px] text-muted hover:bg-bg hover:text-ink"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {historyLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : !historyItems || historyItems.length === 0 ? (
            <p className="text-xs text-muted">No saved Lumen chats yet.</p>
          ) : (
            <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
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
                    className="min-w-0 flex-1 truncate text-left text-xs font-medium text-ink hover:text-green"
                  >
                    {item.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteConversation(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-[8px] text-muted hover:bg-surface hover:text-ink"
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
        aria-label="Lumen conversation"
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
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((msg, idx) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[88%] rounded-[16px] border border-green/25 bg-tint px-4 py-3 text-sm leading-[1.55] whitespace-pre-wrap text-ink sm:max-w-[75%]">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              const isPending =
                generating && idx === messages.length - 1 && !msg.content;

              return (
                <Card key={msg.id} className="gap-3 p-4 sm:p-5">
                  {isPending ? (
                    <div className="space-y-3" aria-busy="true">
                      <p className="text-xs font-medium text-muted">
                        Creating your image...
                      </p>
                      <Skeleton className="aspect-square w-full max-w-sm rounded-[12px]" />
                    </div>
                  ) : (
                    <>
                      {msg.image ? (
                        <div className="overflow-hidden rounded-[12px] border border-line bg-bg">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={msg.image.url}
                            alt="Generated by Lumen"
                            loading="lazy"
                            className="max-h-[460px] w-full object-contain"
                          />
                        </div>
                      ) : null}

                      <SafeMarkdown content={msg.content} />

                      {msg.image ? (
                        <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                          <a
                            href={`/api/assets/${msg.image.id}/download?format=png`}
                            className="inline-flex min-h-8 items-center gap-1.5 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                          >
                            <Download className="size-3.5" aria-hidden="true" />
                            <span>PNG</span>
                          </a>
                          <a
                            href={`/api/assets/${msg.image.id}/download?format=jpg`}
                            className="inline-flex min-h-8 items-center gap-1.5 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                          >
                            <Download className="size-3.5" aria-hidden="true" />
                            <span>JPG</span>
                          </a>
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(msg.image.url)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-8 items-center gap-1.5 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                          >
                            <Share2 className="size-3.5" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>

                          {refineOptions.map((opt) => (
                            <button
                              key={opt.label}
                              type="button"
                              disabled={generating}
                              onClick={() => void sendPrompt(opt.prompt)}
                              className="inline-flex min-h-8 items-center rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:border-green/50 hover:bg-tint disabled:opacity-50"
                            >
                              {opt.label}
                            </button>
                          ))}

                          <button
                            type="button"
                            disabled={generating}
                            onClick={() => {
                              const prevUser = messages[idx - 1];
                              if (prevUser?.role === "user") {
                                void sendPrompt(prevUser.content);
                              }
                            }}
                            className="inline-flex min-h-8 items-center gap-1 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:border-green/50 hover:bg-tint disabled:opacity-50"
                          >
                            <RotateCcw className="size-3" aria-hidden="true" />
                            <span>Try again</span>
                          </button>
                        </div>
                      ) : null}
                    </>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {errorState ? (
          errorState.insufficient ? (
            <Card className="flex flex-col gap-3 border-green/35 bg-tint p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-ink">
                  Not enough credits
                </p>
                <p className="text-xs text-muted">
                  Creating an image costs {cost} credits.
                </p>
              </div>
              <Link
                href="/app/upgrade"
                className="portal-press inline-flex min-h-9 shrink-0 items-center justify-center rounded-[12px] bg-green px-3.5 text-xs font-semibold text-green-ink"
              >
                View plans
              </Link>
            </Card>
          ) : (
            <Card className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-ink sm:text-sm">{errorState.message}</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void sendPrompt(errorState.lastPrompt)}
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
        {hasLowCredits && !errorState?.insufficient ? (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-[12px] border border-green/35 bg-tint px-3 py-2 text-xs text-ink">
            <span>
              Low credits ({summary?.balance ?? 0} left; image needs {cost}).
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
          {/* Aspect ratio + upload preview */}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Aspect ratio">
              {ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAspectRatio(opt.value)}
                  className={cn(
                    "inline-flex min-h-7 items-center rounded-[10px] border px-2.5 text-xs font-medium transition-colors",
                    aspectRatio === opt.value
                      ? "border-green bg-tint text-ink"
                      : "border-line bg-bg text-muted hover:text-ink"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
                aria-label="Upload photo to edit"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={generating}
                className="inline-flex min-h-7 items-center gap-1.5 rounded-[10px] border border-line bg-bg px-2.5 text-xs font-medium text-ink hover:bg-tint disabled:opacity-50"
              >
                <ImagePlus className="size-3.5" aria-hidden="true" />
                <span>Upload photo</span>
              </button>
            </div>
          </div>

          {uploadError ? (
            <p className="mb-2 text-xs text-red-600 dark:text-red-400">
              {uploadError}
            </p>
          ) : null}

          {uploadState ? (
            <div className="mb-2 flex items-center gap-2 rounded-[10px] border border-line bg-bg p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={uploadState.previewUrl}
                alt="Upload preview"
                className="size-10 rounded-[8px] object-cover"
              />
              <span className="min-w-0 flex-1 truncate text-xs text-ink">
                {uploadState.name}
              </span>
              <button
                type="button"
                onClick={clearUpload}
                aria-label="Remove uploaded photo"
                className="inline-flex size-7 items-center justify-center rounded-[8px] text-muted hover:bg-surface hover:text-ink"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <div className="flex items-end gap-2">
            <VoiceInputButton
              disabled={generating}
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
                  if (!generating && input.trim()) {
                    void sendPrompt(input);
                  }
                }
              }}
              aria-label="Describe the image you want"
              placeholder="Describe an image, logo, or photo edit..."
              disabled={generating}
              className="max-h-36 min-h-[44px] flex-1 resize-y bg-transparent px-2 py-1.5 text-sm text-ink placeholder:text-muted focus:outline-none sm:text-base"
            />

            {generating ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                aria-label="Stop generating"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line bg-bg text-ink hover:bg-tint"
              >
                <Square className="size-4 fill-current" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void sendPrompt(input)}
                disabled={!input.trim()}
                aria-label="Create image"
                className="portal-press inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-green text-green-ink disabled:opacity-40"
              >
                <ArrowUp className="size-[18px]" strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
            <div className="flex items-center gap-2">
              <Badge variant="neutral" className="tabular-nums">
                {cost} credits
              </Badge>
              <span className="text-[11px] text-muted">
                Failed runs cost nothing
              </span>
            </div>
            <span className="text-[11px] text-muted">
              JPEG, PNG or WebP up to 5 MB
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
