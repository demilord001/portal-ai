import type * as React from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AppShell } from "@/components/dashboard/app-shell";
import { CreditsProvider } from "@/components/dashboard/credits-provider";
import { isClerkConfigured } from "@/lib/clerk";
import type { CreditsSummary } from "@/lib/credits";
import { getUserProfile } from "@/lib/profile";
import { loadCreditsForRequest } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let userName: string | null = null;
  let initialCredits: CreditsSummary | null = null;
  let initialCreditsError: string | null = null;

  if (isClerkConfigured) {
    const { userId } = await auth();
    if (!userId) {
      redirect("/sign-in");
    }

    const profile = await getUserProfile(userId);
    if (!profile.onboardingComplete) {
      redirect("/onboarding");
    }

    userName = profile.fullName || profile.firstName;

    const creditsResult = await loadCreditsForRequest(userId);
    initialCredits = creditsResult.summary;
    initialCreditsError = creditsResult.error;
  } else {
    initialCreditsError = "Authentication is not configured.";
  }

  return (
    <CreditsProvider
      initialSummary={initialCredits}
      initialError={initialCreditsError}
    >
      <AppShell userName={userName} clerkConfigured={isClerkConfigured}>
        {children}
      </AppShell>
    </CreditsProvider>
  );
}
