"use client";

import * as React from "react";
import { AlertCircle, Check, RefreshCw } from "lucide-react";
import {
  BILLING_FAQS,
  PLAN_LIST,
  SECONDARY_CURRENCY_NOTE,
  type PlanDetails,
} from "@/config/plans";
import { useCredits } from "@/components/dashboard/credits-provider";
import type { PaymentHistoryItem } from "@/lib/payments";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

export interface PlansViewProps {
  paymentsEnabled: boolean;
  paymentHistory: PaymentHistoryItem[];
}

function formatPaymentDate(isoDate: string, timeZone: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-NG", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function paymentStatusBadgeVariant(
  status: PaymentHistoryItem["status"]
): "green" | "neutral" | "danger" {
  if (status === "success") return "green";
  if (status === "failed" || status === "abandoned") return "danger";
  return "neutral";
}

function paymentStatusLabel(status: PaymentHistoryItem["status"]): string {
  if (status === "success") return "Paid";
  if (status === "pending") return "Pending";
  if (status === "abandoned") return "Cancelled";
  return "Failed";
}

function formatPeriodEnd(isoDate: string, timeZone: string): string | null {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-NG", {
    timeZone,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function PlansViewSkeleton() {
  return (
    <div
      className="flex flex-col gap-8"
      aria-busy="true"
      aria-label="Loading plans"
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-28" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </div>

      <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-6 w-48 max-w-full" />
        </div>
        <Skeleton className="h-6 w-28 rounded-full" />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Card key={index} className="flex flex-col justify-between gap-6 p-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-6 w-20" />
                {index === 0 ? (
                  <Skeleton className="h-6 w-24 rounded-full" />
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-9 w-36" />
                <Skeleton className="h-4 w-44" />
              </div>
              <SkeletonText lines={2} />
              <div className="flex flex-col gap-2.5 border-t border-line pt-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
            <Skeleton className="h-11 w-full rounded-[12px]" />
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-48" />
        <Card className="divide-y divide-line p-0">
          {[0, 1, 2].map((index) => (
            <div key={index} className="px-5 py-4">
              <Skeleton className="h-5 w-64 max-w-full" />
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function PlanCardAction({
  plan,
  isCurrentPlan,
  paymentsEnabled,
  checkoutPlan,
  onSelectPlan,
}: {
  plan: PlanDetails;
  isCurrentPlan: boolean;
  paymentsEnabled: boolean;
  checkoutPlan: "starter" | "pro" | null;
  onSelectPlan: (plan: "starter" | "pro") => void;
}) {
  if (plan.id === "free") {
    return (
      <Button
        type="button"
        variant="outline"
        disabled
        className="min-h-11 w-full justify-center text-sm"
      >
        {isCurrentPlan ? "Your current plan" : "Free plan"}
      </Button>
    );
  }

  if (!paymentsEnabled) {
    return (
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant={plan.highlighted ? "primary" : "outline"}
          disabled
          className="min-h-11 w-full justify-center text-sm"
        >
          Paid plans open soon
        </Button>
        <p className="text-center text-xs leading-[1.45] text-muted">
          You can use Portal free in the meantime.
        </p>
      </div>
    );
  }

  if (isCurrentPlan) {
    return (
      <Button
        type="button"
        variant="outline"
        disabled
        className="min-h-11 w-full justify-center text-sm"
      >
        Your current plan
      </Button>
    );
  }

  const paidPlanId = plan.id;
  const isBusy = checkoutPlan !== null;
  const isThisLoading = checkoutPlan === paidPlanId;

  return (
    <Button
      type="button"
      variant={plan.highlighted ? "primary" : "outline"}
      disabled={isBusy}
      onClick={() => onSelectPlan(paidPlanId)}
      className="portal-press min-h-11 w-full justify-center text-sm"
    >
      {isThisLoading ? "Redirecting..." : `Choose ${plan.name}`}
    </Button>
  );
}

export function PlansView({
  paymentsEnabled,
  paymentHistory,
}: PlansViewProps) {
  const { summary, loading, error, retry } = useCredits();
  const [checkoutPlan, setCheckoutPlan] = React.useState<
    "starter" | "pro" | null
  >(null);
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);

  const handleSelectPlan = React.useCallback(
    async (plan: "starter" | "pro") => {
      setCheckoutPlan(plan);
      setCheckoutError(null);

      try {
        const response = await fetch("/api/billing/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan }),
        });

        const payload = (await response.json().catch(() => null)) as {
          authorization_url?: string;
          error?: string;
        } | null;

        if (!response.ok || !payload?.authorization_url) {
          setCheckoutError(
            payload?.error ??
              "We could not start checkout right now. Please try again."
          );
          setCheckoutPlan(null);
          return;
        }

        window.location.assign(payload.authorization_url);
      } catch {
        setCheckoutError(
          "We could not start checkout right now. Please try again."
        );
        setCheckoutPlan(null);
      }
    },
    []
  );

  if (loading) {
    return <PlansViewSkeleton />;
  }

  const currentPlanId = summary?.plan ?? null;
  const formattedPeriodEnd =
    summary?.grant.periodEnd
      ? formatPeriodEnd(summary.grant.periodEnd, summary.timezone)
      : null;

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <section aria-labelledby="plans-heading" className="flex flex-col gap-1.5">
        <h1
          id="plans-heading"
          className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink sm:text-[34px]"
        >
          Plans
        </h1>
        <p className="max-w-2xl text-base leading-[1.55] text-muted">
          Plans are one-time 30-day payments with no automatic renewal.
          Payments are in naira only.
        </p>
      </section>

      {/* Current plan and real credit balance */}
      {error || !summary ? (
        <Card
          role="alert"
          className="gap-3 border-danger/35 bg-danger-tint p-5"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-danger"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-ink">
                Plan details unavailable
              </p>
              <p className="text-sm text-muted">
                {error ||
                  "We could not load your current plan and credits right now."}
              </p>
            </div>
          </div>
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retry}
              className="portal-press min-h-10 bg-surface"
            >
              <RefreshCw
                className="size-3.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Retry</span>
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-wide text-muted uppercase">
              Your account
            </span>
            <p className="text-base font-semibold text-ink tabular-nums">
              {summary.planName} plan &middot;{" "}
              {summary.balance.toLocaleString()} credits left
            </p>
            {formattedPeriodEnd ? (
              <p className="text-xs text-muted">
                Plan ends {formattedPeriodEnd}
              </p>
            ) : (
              <p className="text-xs text-muted">
                One-time 30-day payment with no automatic renewal when you
                upgrade.
              </p>
            )}
          </div>

          <Badge
            variant={summary.plan === "pro" ? "green" : "neutral"}
            className="w-fit"
          >
            {summary.planName} plan
          </Badge>
        </Card>
      )}

      {/* Checkout error */}
      {checkoutError ? (
        <Card
          role="alert"
          className="flex flex-row items-start gap-2.5 border-danger/35 bg-danger-tint p-4"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-danger"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p className="text-sm text-ink">{checkoutError}</p>
        </Card>
      ) : null}

      {/* Plan cards */}
      <section aria-labelledby="compare-plans-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="compare-plans-heading"
            className="text-lg font-bold text-ink"
          >
            Choose a plan
          </h2>
          <p className="text-xs text-muted">{SECONDARY_CURRENCY_NOTE}.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {PLAN_LIST.map((plan) => {
            const isCurrentPlan = currentPlanId === plan.id;

            return (
              <Card
                key={plan.id}
                aria-labelledby={`plan-${plan.id}-title`}
                className={cn(
                  "flex flex-col justify-between gap-6 p-6",
                  isCurrentPlan
                    ? "border-green bg-surface"
                    : plan.highlighted
                      ? "border-green/50 bg-surface"
                      : "border-line bg-surface"
                )}
              >
                <div className="flex flex-col gap-4">
                  {/* Title + badge */}
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      id={`plan-${plan.id}-title`}
                      className="text-lg font-bold text-ink"
                    >
                      {plan.name}
                    </h3>
                    {isCurrentPlan ? (
                      <Badge variant="green" className="shrink-0">
                        Current plan
                      </Badge>
                    ) : null}
                  </div>

                  {/* Price */}
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-[28px] leading-tight font-bold tracking-[-0.025em] text-ink tabular-nums">
                        {plan.priceLabel}
                      </span>
                      {plan.priceSuffix ? (
                        <span className="text-sm text-muted">
                          {plan.priceSuffix}
                        </span>
                      ) : null}
                    </div>
                    {plan.secondaryPriceLabel ? (
                      <p className="text-xs text-muted">
                        {plan.secondaryPriceLabel} ({SECONDARY_CURRENCY_NOTE.toLowerCase()})
                      </p>
                    ) : null}
                    <p className="pt-1 text-sm font-semibold text-green tabular-nums">
                      {plan.creditsSummary}
                    </p>
                  </div>

                  <p className="text-sm leading-[1.5] text-muted">
                    {plan.description}
                  </p>

                  {/* Features */}
                  <ul
                    aria-label={`${plan.name} features`}
                    className="flex flex-col gap-2.5 border-t border-line pt-4"
                  >
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-sm leading-[1.45] text-ink"
                      >
                        <Check
                          className="mt-0.5 size-4 shrink-0 text-green"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action */}
                <PlanCardAction
                  plan={plan}
                  isCurrentPlan={isCurrentPlan}
                  paymentsEnabled={paymentsEnabled}
                  checkoutPlan={checkoutPlan}
                  onSelectPlan={handleSelectPlan}
                />
              </Card>
            );
          })}
        </div>
      </section>

      {/* Payment history */}
      <section
        aria-labelledby="payment-history-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="payment-history-heading"
          className="text-lg font-bold text-ink"
        >
          Payment history
        </h2>

        {paymentHistory.length === 0 ? (
          <Card className="p-5">
            <p className="text-sm text-muted">No payments yet.</p>
          </Card>
        ) : (
          <Card className="divide-y divide-line p-0">
            {paymentHistory.map((item) => {
              const displayDate = formatPaymentDate(
                item.paidAt ?? item.createdAt,
                summary?.timezone ?? "Africa/Lagos"
              );

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {item.planName} plan
                      </span>
                      <Badge variant={paymentStatusBadgeVariant(item.status)}>
                        {paymentStatusLabel(item.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted">
                      {displayDate} &middot; Ref: {item.reference}
                    </p>
                  </div>

                  <span className="text-sm font-semibold text-ink tabular-nums">
                    NGN {item.amountNgn.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </Card>
        )}
      </section>

      {/* FAQ Accordion */}
      <section aria-labelledby="plans-faq-heading" className="flex flex-col gap-3">
        <h2 id="plans-faq-heading" className="text-lg font-bold text-ink">
          Frequently asked questions
        </h2>

        <Card className="p-0">
          <Accordion multiple={false} className="divide-y divide-line">
            {BILLING_FAQS.map((item) => (
              <AccordionItem key={item.id} value={item.id} className="border-0">
                <AccordionTrigger className="min-h-12 items-center rounded-none px-5 py-4 text-sm font-semibold text-ink no-underline hover:bg-bg/60 hover:no-underline focus-visible:z-10 focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-green">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="px-5 pb-4 text-sm leading-[1.6] text-muted">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>
      </section>
    </div>
  );
}
