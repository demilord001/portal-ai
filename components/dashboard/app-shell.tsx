"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { PortalUserButton } from "@/components/auth/portal-user-button";
import { Logo } from "@/components/brand/logo";
import { SidebarContent } from "@/components/dashboard/sidebar-content";
import { cn } from "@/lib/cn";
import type { UserPlanSnapshot } from "@/lib/plans";

export interface AppShellProps {
  planSnapshot: UserPlanSnapshot;
  userName: string | null;
  clerkConfigured: boolean;
  children: React.ReactNode;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (element) =>
      !element.hasAttribute("disabled") &&
      element.getAttribute("aria-hidden") !== "true" &&
      element.offsetParent !== null
  );
}

function isClerkOverlayOpen(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.querySelector(
      ".cl-userButtonPopoverCard, .cl-modalBackdrop, .cl-popoverBox"
    )
  );
}

export function AppShell({
  planSnapshot,
  userName,
  clerkConfigured,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const drawerId = React.useId();
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const drawerPanelRef = React.useRef<HTMLDivElement>(null);

  const [drawerState, setDrawerState] = React.useState<{
    open: boolean;
    pathname: string;
  }>({ open: false, pathname });
  const drawerOpen = drawerState.open && drawerState.pathname === pathname;

  const openDrawer = React.useCallback(() => {
    setDrawerState({ open: true, pathname });
  }, [pathname]);

  const closeDrawer = React.useCallback(
    (restoreFocus = true) => {
      setDrawerState({ open: false, pathname });
      if (restoreFocus) {
        requestAnimationFrame(() => {
          menuButtonRef.current?.focus();
        });
      }
    },
    [pathname]
  );

  // Close drawer if viewport expands to desktop sidebar width (1024px+)
  React.useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setDrawerState((prev) =>
          prev.open ? { open: false, pathname: prev.pathname } : prev
        );
      }
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Move initial focus inside drawer when opened & handle Escape + focus trap
  React.useEffect(() => {
    if (!drawerOpen) return;

    const frame = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (isClerkOverlayOpen()) return;
        event.preventDefault();
        closeDrawer(true);
        return;
      }

      if (event.key === "Tab" && drawerPanelRef.current) {
        if (isClerkOverlayOpen()) return;
        const activeElement = document.activeElement as HTMLElement | null;
        if (activeElement?.closest(".cl-userButtonPopoverCard, .cl-modalBackdrop")) {
          return;
        }

        const focusables = getFocusableElements(drawerPanelRef.current);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey) {
          if (activeElement === first || !drawerPanelRef.current.contains(activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          activeElement === last ||
          !drawerPanelRef.current.contains(activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen, closeDrawer]);

  return (
    <div className="min-h-dvh bg-bg text-ink">
      {/* Desktop fixed left sidebar (1024px and up) */}
      <aside
        aria-label="Workspace sidebar"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-[264px] lg:flex-col lg:border-r lg:border-line lg:bg-surface"
      >
        <SidebarContent
          planSnapshot={planSnapshot}
          userName={userName}
          clerkConfigured={clerkConfigured}
        />
      </aside>

      {/* Main layout area (made inert when mobile drawer is open) */}
      <div
        inert={drawerOpen || undefined}
        className="flex min-h-dvh flex-col lg:pl-[264px]"
      >
        {/* Mobile and tablet top bar */}
        <header className="sticky top-0 z-30 border-b border-line bg-surface lg:hidden">
          <div
            className="flex h-16 items-center justify-between gap-3"
            style={{
              paddingLeft: "max(16px, env(safe-area-inset-left))",
              paddingRight: "max(16px, env(safe-area-inset-right))",
            }}
          >
            <div className="flex items-center gap-3">
              <button
                ref={menuButtonRef}
                type="button"
                aria-label="Open menu"
                aria-expanded={drawerOpen}
                aria-controls={drawerId}
                onClick={openDrawer}
                className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line bg-surface text-ink transition-colors duration-150 select-none hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
              >
                <Menu className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <Link
                href="/app"
                className="inline-flex items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
                aria-label="Portal home"
              >
                <Logo size={26} withWordmark />
              </Link>
            </div>

            <PortalUserButton clerkConfigured={clerkConfigured} />
          </div>
        </header>

        <main
          className="mx-auto flex w-full max-w-[960px] flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          style={{
            paddingBottom: "max(24px, env(safe-area-inset-bottom))",
          }}
        >
          {children}
        </main>
      </div>

      {/* Mobile and tablet slide-in navigation drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          {/* Dimmed backdrop */}
          <div
            aria-hidden="true"
            onClick={() => closeDrawer(true)}
            className="fixed inset-0 bg-ink/40 transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none"
          />

          <div
            ref={drawerPanelRef}
            id={drawerId}
            role="dialog"
            aria-modal="true"
            aria-label="Workspace menu"
            className={cn(
              "fixed inset-y-0 left-0 flex w-[min(280px,84vw)] flex-col overscroll-contain border-r border-line bg-surface transition-transform duration-150 ease-out starting:-translate-x-full motion-reduce:transition-none"
            )}
            style={{
              paddingTop: "env(safe-area-inset-top)",
              paddingBottom: "env(safe-area-inset-bottom)",
              paddingLeft: "env(safe-area-inset-left)",
            }}
          >
            <SidebarContent
              planSnapshot={planSnapshot}
              userName={userName}
              clerkConfigured={clerkConfigured}
              showCloseButton
              closeButtonRef={closeButtonRef}
              onClose={() => closeDrawer(true)}
              onNavigate={() => closeDrawer(false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
