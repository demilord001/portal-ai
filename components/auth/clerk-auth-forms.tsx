"use client";

import { SignIn, SignUp } from "@clerk/nextjs";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { usePortalClerkAppearance } from "@/components/auth/use-portal-clerk-appearance";

export function PortalSignIn({ clerkConfigured }: { clerkConfigured: boolean }) {
  const appearance = usePortalClerkAppearance();

  if (!clerkConfigured) {
    return (
      <div className="flex flex-col gap-4">
        <AuthFormSkeleton />
        <p className="text-xs leading-[1.5] text-muted">
          Add your Clerk keys to <code className="text-ink">.env.local</code>{" "}
          to enable sign-in.
        </p>
      </div>
    );
  }

  return (
    <SignIn
      path="/sign-in"
      routing="path"
      signUpUrl="/sign-up"
      fallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/onboarding"
      fallback={<AuthFormSkeleton />}
      appearance={appearance}
    />
  );
}

export function PortalSignUp({ clerkConfigured }: { clerkConfigured: boolean }) {
  const appearance = usePortalClerkAppearance();

  if (!clerkConfigured) {
    return (
      <div className="flex flex-col gap-4">
        <AuthFormSkeleton />
        <p className="text-xs leading-[1.5] text-muted">
          Add your Clerk keys to <code className="text-ink">.env.local</code>{" "}
          to enable sign-up.
        </p>
      </div>
    );
  }

  return (
    <SignUp
      path="/sign-up"
      routing="path"
      signInUrl="/sign-in"
      fallbackRedirectUrl="/onboarding"
      fallback={<AuthFormSkeleton />}
      appearance={appearance}
    />
  );
}
