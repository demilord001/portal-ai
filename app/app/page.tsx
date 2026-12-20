import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ArrowRight, Lock } from "lucide-react";
import { BrandProfileCard } from "@/components/dashboard/brand-profile-card";
import { CreditsStatusCard } from "@/components/dashboard/credits-status-card";
import { Badge } from "@/components/ui/badge";
import { ASSISTANTS, getAssistantBySlug } from "@/lib/assistants";
import { isClerkConfigured } from "@/lib/clerk";
import { cn } from "@/lib/cn";
import type { BrandProfileInput } from "@/lib/onboarding-schema";
import { getUserProfile } from "@/lib/profile";
import { loadCreditsForRequest } from "@/lib/user-sync";

export const metadata: Metadata = {
  title: "Home",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AppHomePage({
  searchParams,
}: {
  searchParams: Promise<{ assistant?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const assistantParam = Array.isArray(resolvedSearchParams.assistant)
    ? resolvedSearchParams.assistant[0]
    : resolvedSearchParams.assistant;
  const suggestedAssistant = getAssistantBySlug(assistantParam);

  let firstName: string | null = null;
  let brandProfile: BrandProfileInput | null = null;
  let isProUser = false;

  if (isClerkConfigured) {
    const { userId } = await auth();
    if (userId) {
      const [profile, creditsResult] = await Promise.all([
        getUserProfile(userId),
        loadCreditsForRequest(userId),
      ]);
      firstName = profile.firstName;
      brandProfile = profile.brandProfile;
      isProUser = creditsResult.summary?.plan === "pro";
    }
  }

  const starterChips = ASSISTANTS.filter(
    (assistant) => !assistant.isPro || isProUser
  ).flatMap((assistant) =>
    assistant.starterPrompts.map((prompt) => ({
      assistant,
      prompt,
    }))
  );

  const greeting = firstName ? `Welcome, ${firstName}` : "Welcome";

  return (
    <div className="flex flex-col gap-8">
      {/* Greeting */}
      <section aria-labelledby="app-home-heading" className="flex flex-col gap-1.5">
        <h1
          id="app-home-heading"
          className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink sm:text-[34px]"
        >
          {greeting}
        </h1>
        <p className="text-base leading-[1.55] text-muted">
          What do you want to get done today?
        </p>
      </section>

      {/* Live credits and Echo preview status */}
      <section aria-label="Credits and plan status">
        <CreditsStatusCard />
      </section>

      {/* Four assistant cards */}
      <section aria-labelledby="assistants-heading" className="flex flex-col gap-3">
        <h2 id="assistants-heading" className="text-lg font-bold text-ink">
          Your assistants
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ASSISTANTS.map((assistant) => {
            const Icon = assistant.icon;
            const isSuggested = suggestedAssistant?.slug === assistant.slug;
            const showProLock = assistant.isPro && !isProUser;

            return (
              <Link
                key={assistant.slug}
                href={`/app/${assistant.slug}`}
                className={cn(
                  "portal-card-lift portal-press group flex flex-col justify-between gap-4 rounded-[16px] border p-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
                  isSuggested
                    ? "border-green bg-tint"
                    : "border-line bg-surface hover:border-muted/50"
                )}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-[12px]",
                        isSuggested
                          ? "bg-surface text-green"
                          : "bg-tint text-green"
                      )}
                      aria-hidden="true"
                    >
                      <Icon className="size-5" strokeWidth={1.75} />
                    </span>

                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {isSuggested ? (
                        <Badge variant="green">Suggested start</Badge>
                      ) : null}
                      {showProLock ? (
                        <Badge variant="neutral" className="gap-1">
                          <Lock
                            className="size-3"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Pro</span>
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-bold text-ink">
                      {assistant.name}
                    </h3>
                    <p className="text-sm leading-[1.5] text-muted">
                      {assistant.promise}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-green">
                  <span>{showProLock ? "Preview" : "Open"}</span>
                  <ArrowRight
                    className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transform-none"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Try one of these */}
      <section aria-labelledby="starter-prompts-heading" className="flex flex-col gap-3">
        <h2 id="starter-prompts-heading" className="text-lg font-bold text-ink">
          Try one of these
        </h2>

        <div className="flex flex-wrap gap-2">
          {starterChips.map(({ assistant, prompt }) => {
            const Icon = assistant.icon;
            return (
              <Link
                key={`${assistant.slug}-${prompt}`}
                href={`/app/${assistant.slug}?prompt=${encodeURIComponent(prompt)}`}
                aria-label={`${assistant.name}: ${prompt}`}
                className="portal-press inline-flex min-h-10 items-center gap-2 rounded-[12px] border border-line bg-surface px-3.5 py-2 text-sm text-ink transition-colors hover:border-green/50 hover:bg-tint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
              >
                <Icon
                  className="size-4 shrink-0 text-green"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-muted">
                  {assistant.shortName}
                </span>
                <span className="text-sm font-medium text-ink">{prompt}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Your brand profile */}
      <section aria-label="Brand profile">
        <BrandProfileCard initialProfile={brandProfile} />
      </section>
    </div>
  );
}
