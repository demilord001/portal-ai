"use client";

import Link from "next/link";
import { AlertCircle, ArrowRight, AudioLines, RefreshCw } from "lucide-react";
import { useCredits } from "@/components/dashboard/credits-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

export function CreditsStatusCard() {
  const { summary, loading, error, retry } = useCredits();

  if (loading) {
    return (
      <Card
        className="gap-4 p-5"
        aria-busy="true"
        aria-label="Loading credits"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-44" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
        <div className="flex flex-wrap gap-3 border-t border-line pt-3">
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
      </Card>
    );
  }

  if (error || !summary) {
    return (
      <Card
        role="alert"
        className="gap-3 border-danger/35 bg-danger-tint p-5"
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-danger"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-ink">
              Credits unavailable
            </p>
            <p className="text-sm text-muted">
              {error ||
                "We could not load your credits right now. Please try again."}
            </p>
          </div>
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={retry}
            className="portal-press bg-surface"
          >
            <RefreshCw
              className="size-3.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Retry</span>
          </Button>
        </div>
      </Card>
    );
  }

  const progressMax = Math.max(
    summary.monthlyTotalCredits,
    summary.balance,
    1
  );
  const progressValue = Math.max(0, Math.min(summary.balance, progressMax));
  const { echoTaste } = summary;
  const isLowCredits =
    summary.monthlyTotalCredits > 0 &&
    summary.balance < summary.monthlyTotalCredits * 0.2;

  return (
    <div className="flex flex-col gap-3">
      {isLowCredits ? (
        <Card className="flex flex-col gap-3 border-warning/40 bg-bg p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-ink">
              Running low on credits
            </p>
            <p className="text-xs leading-[1.45] text-muted tabular-nums">
              You have {summary.balance.toLocaleString()} of{" "}
              {summary.monthlyTotalCredits.toLocaleString()} monthly credits
              left.
            </p>
          </div>
          <Link
            href="/app/upgrade"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "portal-press min-h-10 w-fit shrink-0 bg-surface text-xs"
            )}
          >
            <span>View plans</span>
            <ArrowRight
              className="size-3.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </Card>
      ) : null}

      <Card className="gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-muted uppercase">
            Credits balance
          </span>
          <p className="text-2xl font-bold tracking-[-0.02em] text-ink tabular-nums">
            {summary.balance.toLocaleString()} credits
          </p>
        </div>

        <Badge variant={summary.plan === "pro" ? "green" : "neutral"}>
          {summary.planName} plan
        </Badge>
      </div>

      <div className="flex flex-col gap-1.5">
        <progress
          value={progressValue}
          max={progressMax}
          aria-label="Credits remaining"
          className="h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 bg-line [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-green [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-green"
        />
        <p className="text-xs text-muted tabular-nums">
          {summary.balance.toLocaleString()} of{" "}
          {summary.monthlyTotalCredits.toLocaleString()} monthly credits
          {summary.grant.bonusGranted > 0
            ? ` (includes ${summary.grant.bonusGranted.toLocaleString()} bonus)`
            : ""}
          {" · "}
          {summary.monthKey} ({summary.timezone})
        </p>
      </div>

      <div className="flex flex-col gap-1.5 border-t border-line pt-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
          <AudioLines
            className="size-3.5 shrink-0 text-green"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>
            {echoTaste.isProUnlocked ? "Echo.ai access" : "Echo.ai free taste"}
          </span>
        </div>

        {echoTaste.isProUnlocked ? (
          <p className="text-xs text-muted">
            Full Echo.ai access is included on your Pro plan.
          </p>
        ) : (
          <div className="flex flex-col gap-1 text-xs text-muted tabular-nums">
            <p>
              Voiceover samples: {echoTaste.voice.remaining} of{" "}
              {echoTaste.voice.limit} left this month (up to{" "}
              {echoTaste.voice.maxSeconds}s each)
              {echoTaste.voice.globalPaused ? " · paused" : ""}
            </p>
            <p>
              Video preview: {echoTaste.video.remaining} of{" "}
              {echoTaste.video.lifetimeLimit} left ({echoTaste.video.maxSeconds}
              s, watermarked)
              {echoTaste.video.globalPaused ? " · paused" : ""}
            </p>
            {echoTaste.pausedMessage ? (
              <p className="font-medium text-warning">
                {echoTaste.pausedMessage}
              </p>
            ) : null}
          </div>
        )}
      </div>
    </Card>
    </div>
  );
}
