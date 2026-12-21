"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUp, Mic } from "lucide-react";
import { useCredits } from "@/components/dashboard/credits-provider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getAssistantBySlug, type AssistantSlug } from "@/lib/assistants";
import { cn } from "@/lib/cn";

export interface AssistantChatShellProps {
  slug: AssistantSlug;
  initialPrompt?: string;
}

export function AssistantChatShell({
  slug,
  initialPrompt = "",
}: AssistantChatShellProps) {
  const assistant = getAssistantBySlug(slug);
  const { summary, loading: creditsLoading } = useCredits();
  const [selectedPrompt, setSelectedPrompt] = React.useState<{
    base: string;
    value: string;
  } | null>(null);

  const draftPrompt =
    selectedPrompt && selectedPrompt.base === initialPrompt
      ? selectedPrompt.value
      : initialPrompt;

  if (!assistant) {
    return null;
  }

  const Icon = assistant.icon;
  const isEcho = slug === "echo";
  const isProUnlocked = summary?.echoTaste.isProUnlocked ?? false;
  const echoTaste = summary?.echoTaste;

  return (
    <div className="flex flex-1 flex-col justify-between gap-6">
      {/* Header */}
      <header className="flex flex-col gap-2 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
            aria-hidden="true"
          >
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <h1 className="text-[24px] leading-[1.2] font-bold tracking-[-0.02em] text-ink sm:text-[28px]">
                {assistant.name}
              </h1>
              {isEcho && !isProUnlocked ? (
                <Badge variant="neutral">Pro</Badge>
              ) : null}
              <Badge variant="neutral">Preview</Badge>
            </div>
            <p className="text-sm text-muted sm:text-base">{assistant.promise}</p>
          </div>
        </div>
      </header>

      {/* Free taste allowance on Echo for Free/Starter users */}
      {isEcho && !isProUnlocked ? (
        creditsLoading ? (
          <Card className="p-4" aria-busy="true" aria-label="Loading Echo allowance">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="mt-2 h-4 w-72 max-w-full" />
          </Card>
        ) : echoTaste ? (
          <Card className="flex flex-col gap-3 border-green/35 bg-tint p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-ink">
                Free taste allowance
              </p>
              <p className="text-xs leading-[1.5] text-muted tabular-nums">
                Voiceover: {echoTaste.voice.remaining} of{" "}
                {echoTaste.voice.limit} left this month (up to{" "}
                {echoTaste.voice.maxSeconds}s) &middot; Short video:{" "}
                {echoTaste.video.remaining} of {echoTaste.video.lifetimeLimit}{" "}
                left (up to {echoTaste.video.maxSeconds}s, watermarked)
              </p>
              {echoTaste.pausedMessage ? (
                <p className="text-xs text-muted">{echoTaste.pausedMessage}</p>
              ) : null}
            </div>
            <Link
              href="/app/upgrade"
              className="portal-press inline-flex min-h-9 shrink-0 items-center justify-center rounded-[12px] border border-line bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            >
              Upgrade to Pro
            </Link>
          </Card>
        ) : null
      ) : null}

      {/* Message area / empty state */}
      <section
        aria-label={`${assistant.name} conversation`}
        className="flex flex-1 flex-col justify-center py-4"
      >
        <Card className="mx-auto w-full max-w-2xl gap-5 p-6">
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
              {assistant.starterPrompts.map((prompt) => {
                const isSelected = draftPrompt === prompt;
                return (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() =>
                      setSelectedPrompt({ base: initialPrompt, value: prompt })
                    }
                    className={cn(
                      "portal-press inline-flex min-h-10 cursor-pointer items-center rounded-[12px] border px-3.5 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
                      isSelected
                        ? "border-green bg-tint text-ink"
                        : "border-line bg-bg text-ink hover:border-green/50 hover:bg-tint/60"
                    )}
                  >
                    {prompt}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      </section>

      {/* Disabled composer bar */}
      <div className="sticky bottom-0 z-10 bg-bg pt-2">
        <div className="rounded-[16px] border border-line bg-surface p-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              aria-label="Voice input (arrives soon)"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line bg-bg text-muted opacity-50"
            >
              <Mic className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <Input
              type="text"
              value={draftPrompt}
              readOnly
              disabled
              aria-label={`Message ${assistant.name}`}
              placeholder={`Ask ${assistant.name} anything...`}
              className="h-10 flex-1 border-transparent bg-transparent px-2 text-sm shadow-none sm:text-base"
            />

            <button
              type="button"
              disabled
              aria-label="Send message"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-green text-green-ink opacity-50"
            >
              <ArrowUp className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="mt-2 px-1 text-xs text-muted">Chat arrives soon.</p>
      </div>
    </div>
  );
}
