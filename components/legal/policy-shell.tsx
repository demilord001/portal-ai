import type * as React from "react";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export interface PolicyShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function PolicyShell({ title, subtitle, children }: PolicyShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="portal-container flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            aria-label="Portal home"
          >
            <Logo size={26} withWordmark />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[12px] border border-line bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            >
              <ArrowLeft
                className="size-4 text-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Home</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="portal-container flex-1 py-10 sm:py-14">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
          {/* Draft banner */}
          <div
            role="note"
            className="flex items-center gap-2.5 rounded-[12px] border border-green/30 bg-tint px-4 py-3 text-sm font-medium text-ink"
          >
            <FileText
              className="size-4 shrink-0 text-green"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Draft: to be reviewed before launch.</span>
          </div>

          <header className="flex flex-col gap-2 border-b border-line pb-6">
            <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink sm:text-[36px]">
              {title}
            </h1>
            <p className="text-base leading-[1.55] text-muted">{subtitle}</p>
          </header>

          <article className="flex flex-col gap-8 text-sm leading-[1.65] text-ink sm:text-base">
            {children}
          </article>
        </div>
      </main>

      <footer className="border-t border-line bg-surface py-8">
        <div className="portal-container flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-muted">Portal. Made in Nigeria.</p>
          <nav
            aria-label="Policy links"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted"
          >
            <Link
              href="/"
              className="rounded-[6px] py-1 transition-colors hover:text-ink"
            >
              Home
            </Link>
            <Link
              href="/privacy"
              className="rounded-[6px] py-1 transition-colors hover:text-ink"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="rounded-[6px] py-1 transition-colors hover:text-ink"
            >
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
