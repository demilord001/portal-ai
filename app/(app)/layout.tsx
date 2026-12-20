import type * as React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { PortalUserButton } from "@/components/auth/portal-user-button";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { isClerkConfigured } from "@/lib/clerk";
import { getUserProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function AppGroupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (isClerkConfigured) {
    const { userId } = await auth();
    if (!userId) {
      redirect("/sign-in");
    }

    const profile = await getUserProfile(userId);
    if (!profile.onboardingComplete) {
      redirect("/onboarding");
    }
  }

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="portal-container flex h-16 items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            aria-label="Portal dashboard"
          >
            <Logo size={28} withWordmark />
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <PortalUserButton clerkConfigured={isClerkConfigured} />
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}
