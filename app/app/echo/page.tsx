import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getAssistantBySlug } from "@/lib/assistants";
import { cn } from "@/lib/cn";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Echo.ai",
  robots: {
    index: false,
    follow: false,
  },
};

export default function EchoPage() {
  const echo = getAssistantBySlug("echo");
  if (!echo) return null;

  const Icon = echo.icon;
  const proPlan = PLANS.pro;

  return (
    <div className="flex flex-col gap-6">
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
                {echo.name}
              </h1>
              <Badge variant="neutral" className="gap-1">
                <Lock className="size-3" strokeWidth={1.75} aria-hidden="true" />
                <span>Pro</span>
              </Badge>
            </div>
            <p className="text-sm text-muted sm:text-base">{echo.promise}</p>
          </div>
        </div>
      </header>

      {/* Locked preview details */}
      <Card className="gap-4 p-6">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-base font-semibold text-ink">What Echo.ai does</h2>
          <p className="text-sm leading-[1.55] text-muted">
            {echo.description}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-line pt-4">
          <span className="text-xs font-semibold tracking-wide text-muted uppercase">
            Example prompts
          </span>
          <ul className="flex flex-col gap-2">
            {echo.starterPrompts.map((prompt) => (
              <li
                key={prompt}
                className="flex items-center gap-2.5 rounded-[12px] border border-line bg-bg px-3.5 py-2.5 text-sm text-muted"
              >
                <Lock
                  className="size-3.5 shrink-0 text-muted"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{prompt}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      {/* Upgrade card */}
      <Card className="gap-4 border-green/35 bg-tint p-6">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg font-bold text-ink">
            Echo.ai is on the Pro plan. {proPlan.priceLabel} a month.
          </h2>
          <p className="text-sm leading-[1.55] text-muted">
            Unlock voiceovers, background music, short video clips, and audio or
            video translation with {proPlan.summary}.
          </p>
        </div>

        <div>
          <Link
            href="/app/upgrade"
            className={cn(
              buttonVariants({ variant: "primary", size: "md" }),
              "portal-press w-full sm:w-auto"
            )}
          >
            Upgrade
          </Link>
        </div>
      </Card>
    </div>
  );
}
