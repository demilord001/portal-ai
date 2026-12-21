import type * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const HIGHLIGHTS = [
  "Four assistants for writing, business, images and voice.",
  "Pay in naira by bank transfer or card.",
  "Start free, upgrade only when you need more.",
] as const;

export interface AuthShellProps {
  mode: "sign-in" | "sign-up";
  heading: string;
  subheading: string;
  children: React.ReactNode;
}

export function AuthShell({
  mode,
  heading,
  subheading,
  children,
}: AuthShellProps) {
  const isSignIn = mode === "sign-in";

  return (
    <div className="min-h-dvh bg-bg text-ink lg:grid lg:grid-cols-2">
      {/* Desktop left navy panel */}
      <aside
        aria-label="About Portal"
        className="hidden flex-col justify-between bg-navy p-10 text-navy-ink lg:flex xl:p-14"
      >
        <div className="flex max-w-md flex-col gap-8">
          <Link
            href="/"
            className="inline-flex w-fit items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            style={
              {
                "--ink": "var(--navy-ink)",
                "--green": "#2fa57a",
              } as React.CSSProperties
            }
            aria-label="Portal home"
          >
            <Logo size={32} withWordmark />
          </Link>

          <ul className="flex flex-col gap-4">
            {HIGHLIGHTS.map((line) => (
              <li
                key={line}
                className="flex items-start gap-3 text-base leading-[1.55] text-navy-ink"
              >
                <span
                  className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-tint/20 text-[#2fa57a]"
                  aria-hidden="true"
                >
                  <Check className="size-3.5" strokeWidth={2} />
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-navy-muted">Portal. Made in Nigeria.</p>
      </aside>

      {/* Right column (and mobile single column) */}
      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 lg:justify-end">
          <Link
            href="/"
            className="inline-flex items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green lg:hidden"
            aria-label="Portal home"
          >
            <Logo size={28} withWordmark />
          </Link>

          <ThemeToggle />
        </header>

        <main className="flex flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8">
          <div className="flex w-full max-w-[440px] min-w-0 flex-col gap-6">
            <div className="flex flex-col gap-1.5 text-center lg:text-left">
              <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink sm:text-[32px]">
                {heading}
              </h1>
              <p className="text-sm leading-[1.55] text-muted sm:text-base">
                {subheading}
              </p>
            </div>

            <div className="min-h-[360px] w-full min-w-0 overflow-hidden rounded-[16px] border border-line bg-surface p-5 sm:p-6">
              {children}
            </div>

            <div className="flex flex-col items-center gap-3 text-center text-sm text-muted lg:items-start lg:text-left">
              <p>
                {isSignIn ? "New to Portal? " : "Already have an account? "}
                <Link
                  href={isSignIn ? "/sign-up" : "/sign-in"}
                  className="font-medium text-green underline-offset-4 hover:underline"
                >
                  {isSignIn ? "Create your account" : "Sign in"}
                </Link>
              </p>

              <div className="flex items-center gap-4 text-xs text-muted">
                <Link
                  href="/terms"
                  className="rounded-[4px] py-0.5 transition-colors hover:text-ink"
                >
                  Terms
                </Link>
                <Link
                  href="/privacy"
                  className="rounded-[4px] py-0.5 transition-colors hover:text-ink"
                >
                  Privacy
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
