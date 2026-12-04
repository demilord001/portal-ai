"use client";

import * as React from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function LandingHeader() {
  const sentinelRef = React.useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setScrolled(!entry.isIntersecting);
      },
      { threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none h-px w-full"
      />
      <header
        data-scrolled={scrolled ? "true" : "false"}
        className={cn(
          "sticky top-0 z-40 w-full border-b transition-colors duration-150",
          scrolled ? "border-line bg-surface" : "border-transparent bg-bg"
        )}
      >
        <div className="portal-container flex h-16 items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            aria-label="Portal home"
          >
            <Logo size={28} withWordmark />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-2 sm:gap-3"
          >
            <Link
              href="#pricing"
              className="hidden rounded-[8px] px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink md:inline-flex"
            >
              Pricing
            </Link>
            <ThemeToggle />
            <Link
              href="/sign-in"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "portal-press"
              )}
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}
