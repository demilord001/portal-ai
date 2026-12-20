import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { PortalUserButton } from "@/components/auth/portal-user-button";
import { Logo } from "@/components/brand/logo";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { isClerkConfigured } from "@/lib/clerk";
import { getUserProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Onboarding",
  description: "Meet your assistants and set up your brand profile.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function OnboardingPage() {
  let firstName: string | null = null;

  if (isClerkConfigured) {
    const { userId } = await auth();
    if (!userId) {
      redirect("/sign-in");
    }

    const profile = await getUserProfile(userId);
    if (profile.onboardingComplete) {
      redirect("/app");
    }
    firstName = profile.firstName;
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

      <main className="portal-container py-8 sm:py-12">
        <OnboardingFlow firstName={firstName} />
      </main>
    </div>
  );
}
