import type * as React from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AppShell } from "@/components/dashboard/app-shell";
import { isClerkConfigured } from "@/lib/clerk";
import { getPlaceholderUserPlan } from "@/lib/plans";
import { getUserProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let userName: string | null = null;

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
  }

  const planSnapshot = getPlaceholderUserPlan();

  return (
    <AppShell
      planSnapshot={planSnapshot}
      userName={userName}
      clerkConfigured={isClerkConfigured}
    >
      {children}
    </AppShell>
  );
}
