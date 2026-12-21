"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Clock, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export interface BillingCallbackViewProps {
  reference: string | null;
}

type VerifyState =
  | { status: "verifying" }
  | { status: "success"; planName: string; balance?: number }
  | { status: "pending"; planName?: string }
  | { status: "failed"; message: string };

const MAX_POLL_ATTEMPTS = 5;
const POLL_INTERVAL_MS = 2000;

function CallbackSkeleton() {
  return (
    <Card
      className="mx-auto flex w-full max-w-lg flex-col gap-5 p-6 sm:p-8"
      aria-busy="true"
      aria-label="Verifying payment"
    >
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-4 w-60 max-w-full" />
        </div>
      </div>
      <SkeletonText lines={2} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-11 flex-1 rounded-[12px]" />
        <Skeleton className="h-11 flex-1 rounded-[12px]" />
      </div>
    </Card>
  );
}

export function BillingCallbackView({ reference }: BillingCallbackViewProps) {
  const [state, setState] = React.useState<VerifyState>(() =>
    reference
      ? { status: "verifying" }
      : {
          status: "failed",
          message: "No payment reference was provided.",
        }
  );
  const [attemptSeed, setAttemptSeed] = React.useState(0);

  React.useEffect(() => {
    if (!reference) return;

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    async function checkOnce(attempt: number) {
      if (cancelled || !reference) return;

      try {
        const response = await fetch(
          `/api/billing/verify?reference=${encodeURIComponent(reference)}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const data = (await response.json().catch(() => null)) as {
          status?: string;
          planName?: string;
          balance?: number;
          error?: string;
        } | null;

        if (cancelled) return;

        if (!response.ok) {
          setState({
            status: "failed",
            message:
              data?.error ??
              "We could not verify this payment right now. Please try again.",
          });
          return;
        }

        if (data?.status === "success") {
          setState({
            status: "success",
            planName: data.planName ?? "Paid",
            balance:
              typeof data.balance === "number" ? data.balance : undefined,
          });
          return;
        }

        if (data?.status === "failed") {
          setState({
            status: "failed",
            message:
              "This payment was not completed. No money was taken for a failed charge.",
          });
          return;
        }

        if (attempt < MAX_POLL_ATTEMPTS) {
          timerId = setTimeout(() => {
            void checkOnce(attempt + 1);
          }, POLL_INTERVAL_MS);
          return;
        }

        setState({
          status: "pending",
          planName: data?.planName,
        });
      } catch {
        if (cancelled) return;
        setState({
          status: "failed",
          message:
            "We could not reach the server to verify your payment. Please try again.",
        });
      }
    }

    void checkOnce(1);

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [reference, attemptSeed]);

  const handleCheckAgain = () => {
    setState({ status: "verifying" });
    setAttemptSeed((value) => value + 1);
  };

  if (state.status === "verifying") {
    return (
      <div className="flex flex-col gap-4">
        <CallbackSkeleton />
        <p className="text-center text-xs text-muted">
          Confirming your payment with Paystack...
        </p>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <Card className="mx-auto flex w-full max-w-lg flex-col gap-6 p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tint text-green">
            <CheckCircle2 className="size-5" strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-ink">Payment confirmed</h1>
              <Badge variant="green">{state.planName} plan</Badge>
            </div>
            <p className="text-sm leading-[1.55] text-muted">
              Your {state.planName} plan is now active for the next 30 days.
            </p>
          </div>
        </div>

        {typeof state.balance === "number" ? (
          <div className="rounded-[12px] border border-line bg-bg px-4 py-3">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              Available balance
            </p>
            <p className="mt-1 text-2xl font-bold text-ink tabular-nums">
              {state.balance.toLocaleString()} credits
            </p>
          </div>
        ) : null}

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link
            href="/app"
            className="portal-press inline-flex min-h-11 flex-1 items-center justify-center rounded-[12px] bg-green px-4 text-sm font-semibold text-white transition-colors hover:bg-green/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
          >
            Go to dashboard
          </Link>
          <Link
            href="/app/upgrade"
            className="portal-press inline-flex min-h-11 flex-1 items-center justify-center rounded-[12px] border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
          >
            View plans
          </Link>
        </div>
      </Card>
    );
  }

  if (state.status === "pending") {
    return (
      <Card className="mx-auto flex w-full max-w-lg flex-col gap-6 p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tint text-green">
            <Clock className="size-5" strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-bold text-ink">
              Payment still pending
            </h1>
            <p className="text-sm leading-[1.55] text-muted">
              Paystack has not confirmed your{" "}
              {state.planName ? `${state.planName} ` : ""}payment yet. Once
              confirmed, your plan and credits update automatically.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            type="button"
            variant="primary"
            onClick={handleCheckAgain}
            className="portal-press min-h-11 flex-1 justify-center text-sm"
          >
            <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Check again</span>
          </Button>
          <Link
            href="/app/upgrade"
            className="portal-press inline-flex min-h-11 flex-1 items-center justify-center rounded-[12px] border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
          >
            Back to plans
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card
      role="alert"
      className="mx-auto flex w-full max-w-lg flex-col gap-6 border-danger/35 p-6 sm:p-8"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger-tint text-danger">
          <AlertCircle className="size-5" strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-ink">Payment not completed</h1>
          <p className="text-sm leading-[1.55] text-muted">{state.message}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        {reference ? (
          <Button
            type="button"
            variant="outline"
            onClick={handleCheckAgain}
            className="portal-press min-h-11 flex-1 justify-center text-sm"
          >
            <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Check again</span>
          </Button>
        ) : null}
        <Link
          href="/app/upgrade"
          className="portal-press inline-flex min-h-11 flex-1 items-center justify-center rounded-[12px] bg-green px-4 text-sm font-semibold text-white transition-colors hover:bg-green/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
        >
          Back to plans
        </Link>
      </div>
    </Card>
  );
}
