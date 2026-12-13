import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { PortalUserButton } from "@/components/auth/portal-user-button";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";
import { isClerkConfigured } from "@/lib/clerk";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Onboarding",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function OnboardingPlaceholderPage() {
  if (isClerkConfigured) {
    const { userId } = await auth();
    if (!userId) {
      redirect("/sign-in");
    }
  }

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="portal-container flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            aria-label="Portal home"
          >
            <Logo size={28} withWordmark />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <PortalUserButton clerkConfigured={isClerkConfigured} />
          </div>
        </div>
      </header>

      <main className="portal-container flex flex-col gap-6 py-10">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <Card className="justify-between gap-4">
            <div className="flex flex-col gap-3">
              <Skeleton className="h-5 w-28" />
              <p className="text-base font-medium text-ink">
                You are signed in. Onboarding comes next.
              </p>
            </div>
            <div>
              <Link
                href="/app"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Go to workspace
              </Link>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
