"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Folder, Home, Lock, X } from "lucide-react";
import { PortalUserButton } from "@/components/auth/portal-user-button";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ASSISTANTS } from "@/lib/assistants";
import { cn } from "@/lib/cn";
import type { UserPlanSnapshot } from "@/lib/plans";

export interface SidebarContentProps {
  planSnapshot: UserPlanSnapshot;
  userName: string | null;
  clerkConfigured: boolean;
  onNavigate?: () => void;
  showCloseButton?: boolean;
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>;
  onClose?: () => void;
}

export function SidebarContent({
  planSnapshot,
  userName,
  clerkConfigured,
  onNavigate,
  showCloseButton = false,
  closeButtonRef,
  onClose,
}: SidebarContentProps) {
  const pathname = usePathname();
  const isHomeActive = pathname === "/app";
  const isProUser = planSnapshot.plan.id === "pro";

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
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              {planSnapshot.plan.name} plan
            </span>
            <span className="text-xs font-medium text-muted tabular-nums">
              {planSnapshot.creditsRemaining.toLocaleString()} /{" "}
              {planSnapshot.creditsTotal.toLocaleString()}
            </span>
          </div>

          <progress
            value={planSnapshot.creditsRemaining}
            max={planSnapshot.creditsTotal}
            aria-label="Credits remaining"
            className="h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 bg-line [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-green [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-green"
          />

          <p className="text-xs text-muted tabular-nums">
            {planSnapshot.creditsRemaining.toLocaleString()} of{" "}
            {planSnapshot.creditsTotal.toLocaleString()} credits
          </p>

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
