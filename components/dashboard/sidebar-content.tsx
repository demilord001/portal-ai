"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  CreditCard,
  Folder,
  Home,
  Lock,
  RefreshCw,
  User,
  X,
} from "lucide-react";
import { PortalUserButton } from "@/components/auth/portal-user-button";
import { Logo } from "@/components/brand/logo";
import { useCredits } from "@/components/dashboard/credits-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ASSISTANTS } from "@/lib/assistants";
import { cn } from "@/lib/cn";

export interface SidebarContentProps {
  userName: string | null;
  clerkConfigured: boolean;
  onNavigate?: () => void;
  showCloseButton?: boolean;
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>;
  onClose?: () => void;
}

export function SidebarContent({
  userName,
  clerkConfigured,
  onNavigate,
  showCloseButton = false,
  closeButtonRef,
  onClose,
}: SidebarContentProps) {
  const pathname = usePathname();
  const isHomeActive = pathname === "/app";
  const isPlansActive =
    pathname === "/app/upgrade" || pathname.startsWith("/app/upgrade/");
  const isAccountActive =
    pathname === "/app/account" || pathname.startsWith("/app/account/");
  const { summary, loading, error, retry } = useCredits();
  const isProUser = summary?.plan === "pro";

  const progressMax = summary
    ? Math.max(summary.monthlyTotalCredits, summary.balance, 1)
    : 1;
  const progressValue = summary
    ? Math.max(0, Math.min(summary.balance, progressMax))
    : 0;

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-4 p-4">
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-0.5">
        {/* Sidebar top */}
        <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
          <Link
            href="/app"
            onClick={onNavigate}
            className="inline-flex items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            aria-label="Portal home"
          >
            <Logo size={26} withWordmark />
          </Link>

          {showCloseButton && onClose ? (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-[12px] border border-line bg-surface text-ink transition-colors duration-150 select-none hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            >
              <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Navigation */}
        <nav aria-label="Workspace" className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <Link
              href="/app"
              onClick={onNavigate}
              aria-current={isHomeActive ? "page" : undefined}
              className={cn(
                "group flex min-h-10 items-center gap-3 rounded-[12px] px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
                isHomeActive
                  ? "bg-tint font-semibold text-ink"
                  : "font-medium text-muted hover:bg-bg hover:text-ink"
              )}
            >
              <Home
                className={cn(
                  "size-[18px] shrink-0 transition-colors",
                  isHomeActive
                    ? "text-green"
                    : "text-muted group-hover:text-ink"
                )}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Home</span>
            </Link>

            <Link
              href="/app/upgrade"
              onClick={onNavigate}
              aria-current={isPlansActive ? "page" : undefined}
              className={cn(
                "group flex min-h-10 items-center gap-3 rounded-[12px] px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
                isPlansActive
                  ? "bg-tint font-semibold text-ink"
                  : "font-medium text-muted hover:bg-bg hover:text-ink"
              )}
            >
              <CreditCard
                className={cn(
                  "size-[18px] shrink-0 transition-colors",
                  isPlansActive
                    ? "text-green"
                    : "text-muted group-hover:text-ink"
                )}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Plans</span>
            </Link>

            <Link
              href="/app/account"
              onClick={onNavigate}
              aria-current={isAccountActive ? "page" : undefined}
              className={cn(
                "group flex min-h-10 items-center gap-3 rounded-[12px] px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
                isAccountActive
                  ? "bg-tint font-semibold text-ink"
                  : "font-medium text-muted hover:bg-bg hover:text-ink"
              )}
            >
              <User
                className={cn(
                  "size-[18px] shrink-0 transition-colors",
                  isAccountActive
                    ? "text-green"
                    : "text-muted group-hover:text-ink"
                )}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Account</span>
            </Link>

            <div className="mt-3 flex flex-col gap-1">
              <span className="px-3 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">
                Assistants
              </span>
              {ASSISTANTS.map((assistant) => {
                const Icon = assistant.icon;
                const href = `/app/${assistant.slug}`;
                const isActive =
                  pathname === href || pathname.startsWith(`${href}/`);
                const showProLock = assistant.isPro && !isProUser;

                return (
                  <Link
                    key={assistant.slug}
                    href={href}
                    onClick={onNavigate}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group flex min-h-10 items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
                      isActive
                        ? "bg-tint font-semibold text-ink"
                        : "font-medium text-muted hover:bg-bg hover:text-ink"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Icon
                        className={cn(
                          "size-[18px] shrink-0 transition-colors",
                          isActive
                            ? "text-green"
                            : "text-muted group-hover:text-ink"
                        )}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="truncate">{assistant.name}</span>
                    </span>

                    {showProLock ? (
                      <Badge
                        variant="neutral"
                        className="shrink-0 gap-1 px-2 py-0 text-[11px] font-semibold"
                      >
                        <Lock
                          className="size-3"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>Pro</span>
                      </Badge>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Projects group */}
          <div className="flex flex-col gap-2">
            <span className="px-3 text-xs font-semibold tracking-wide text-muted uppercase">
              Projects
            </span>
            <div className="flex items-start gap-2.5 rounded-[12px] border border-line bg-bg px-3 py-3 text-xs leading-[1.5] text-muted">
              <Folder
                className="mt-0.5 size-4 shrink-0 text-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>No projects yet. Projects arrive soon.</span>
            </div>
          </div>
        </nav>
      </div>

      {/* Sidebar bottom */}
      <div className="flex shrink-0 flex-col gap-3 border-t border-line pt-4">
        <div className="flex flex-col gap-2.5 rounded-[12px] border border-line bg-bg p-3.5">
          {loading ? (
            <div
              className="flex flex-col gap-2"
              aria-busy="true"
              aria-label="Loading credits"
            >
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3.5 w-16" />
                <Skeleton className="h-3.5 w-14" />
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" />
              <Skeleton className="h-3.5 w-28" />
            </div>
          ) : error || !summary ? (
            <div className="flex flex-col gap-2" role="alert">
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 size-3.5 shrink-0 text-danger"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p className="text-xs leading-[1.45] text-muted">
                  {error || "Credits unavailable right now."}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={retry}
                className="portal-press h-8 w-full bg-surface text-xs"
              >
                <RefreshCw
                  className="size-3"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Retry</span>
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  {summary.planName} plan
                </span>
                <span className="text-xs font-medium text-muted tabular-nums">
                  {summary.balance.toLocaleString()} /{" "}
                  {summary.monthlyTotalCredits.toLocaleString()}
                </span>
              </div>

              <progress
                value={progressValue}
                max={progressMax}
                aria-label="Credits remaining"
                className="h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 bg-line [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-green [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-green"
              />

              <p className="text-xs text-muted tabular-nums">
                {summary.balance.toLocaleString()} of{" "}
                {summary.monthlyTotalCredits.toLocaleString()} credits
              </p>

              {summary.echoTaste.isProUnlocked ? (
                <p className="text-xs text-muted">Echo.ai included</p>
              ) : summary.echoTaste.pausedMessage ? (
                <p className="text-xs leading-[1.4] text-warning">
                  {summary.echoTaste.pausedMessage}
                </p>
              ) : (
                <p className="text-xs text-muted tabular-nums">
                  Echo taste: {summary.echoTaste.voice.remaining} voice,{" "}
                  {summary.echoTaste.video.remaining} video left
                </p>
              )}
            </>
          )}

          <Link
            href="/app/upgrade"
            onClick={onNavigate}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "portal-press h-9 w-full bg-surface text-xs"
            )}
          >
            Upgrade
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <PortalUserButton clerkConfigured={clerkConfigured} />
            <span className="truncate text-sm font-medium text-ink">
              {userName || "Account"}
            </span>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
}
