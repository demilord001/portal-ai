"use client";

import * as React from "react";
import { PenLine } from "lucide-react";
import { TiltSurface } from "@/components/landing/tilt-surface";
import { Badge } from "@/components/ui/badge";

const USER_PROMPT =
  "Write a short cold email to a Lagos logistics company about my packaging service.";

const REPLY_SUBJECT = "Subject: Sturdier packaging for your Lagos deliveries";
const REPLY_BODY =
  "Hello, I run a packaging company that supplies strong, branded boxes to delivery businesses across Lagos. Damaged parcels cost you money and customers. Could we send you a free sample pack this week?";

const FULL_REPLY = `${REPLY_SUBJECT}\n\n${REPLY_BODY}`;
const INITIAL_CREDITS = 400;
const FINAL_CREDITS = 380;

function subscribeReducedMotion(callback: () => void) {
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function HeroChatDemo() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const prefersReducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const [typedChars, setTypedChars] = React.useState(0);
  const [credits, setCredits] = React.useState(INITIAL_CREDITS);
  const hasPlayedRef = React.useRef(false);

  const displayedChars = prefersReducedMotion ? FULL_REPLY.length : typedChars;
  const displayedCredits = prefersReducedMotion ? FINAL_CREDITS : credits;

  React.useEffect(() => {
    const node = containerRef.current;
    if (!node || prefersReducedMotion || hasPlayedRef.current) return;

    let rafId: number | null = null;
    let countRafId: number | null = null;

    const startDemo = () => {
      if (hasPlayedRef.current) return;
      hasPlayedRef.current = true;

      const typingDurationMs = 1800;
      const startTime = performance.now();

      const stepType = (now: number) => {
        const progress = Math.min((now - startTime) / typingDurationMs, 1);
        const nextChars = Math.floor(progress * FULL_REPLY.length);
        setTypedChars(nextChars);

        if (progress < 1) {
          rafId = requestAnimationFrame(stepType);
          return;
        }

        setTypedChars(FULL_REPLY.length);

        const countDurationMs = 450;
        const countStart = performance.now();

        const stepCount = (countNow: number) => {
          const countProgress = Math.min(
            (countNow - countStart) / countDurationMs,
            1
          );
          const nextCredits = Math.round(
            INITIAL_CREDITS - (INITIAL_CREDITS - FINAL_CREDITS) * countProgress
          );
          setCredits(nextCredits);

          if (countProgress < 1) {
            countRafId = requestAnimationFrame(stepCount);
          } else {
            setCredits(FINAL_CREDITS);
          }
        };

        countRafId = requestAnimationFrame(stepCount);
      };

      rafId = requestAnimationFrame(stepType);
    };

    if (typeof IntersectionObserver === "undefined") {
      rafId = requestAnimationFrame(startDemo);
      return () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          startDemo();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (countRafId !== null) cancelAnimationFrame(countRafId);
    };
  }, [prefersReducedMotion]);

  const splitIndex = REPLY_SUBJECT.length + 2;
  const visibleSubject = FULL_REPLY.slice(
    0,
    Math.min(displayedChars, REPLY_SUBJECT.length)
  );
  const visibleBody =
    displayedChars > splitIndex ? FULL_REPLY.slice(splitIndex, displayedChars) : "";
  const isTyping = !prefersReducedMotion && displayedChars < FULL_REPLY.length;

  return (
    <TiltSurface ref={containerRef} className="w-full">
      <div className="flex flex-col overflow-hidden rounded-[16px] border border-line bg-surface">
        {/* Chat window header */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-tint text-green"
              aria-hidden="true"
            >
              <PenLine className="size-4" strokeWidth={1.75} />
            </span>
            <span className="text-sm font-semibold text-ink">Quill.ai</span>
          </div>
          <Badge variant="tint">Writing</Badge>
        </div>

        {/* Chat conversation */}
        <div className="flex flex-col gap-3.5 p-4 sm:p-5">
          {/* User message */}
          <div className="ml-auto max-w-[92%] rounded-[12px] border border-line bg-bg px-3.5 py-2.5 text-sm leading-[1.55] text-ink">
            {USER_PROMPT}
          </div>

          {/* Assistant reply (zero-CLS grid overlay) */}
          <div className="rounded-[12px] border border-line bg-surface p-3.5 sm:p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-green">Quill.ai</span>
              <span className="text-xs text-muted">
                {isTyping ? "Writing..." : "Draft ready"}
              </span>
            </div>

            <div className="grid text-sm leading-[1.6] text-ink">
              {/* Static invisible placeholder to lock final height (CLS = 0) */}
              <div
                aria-hidden="true"
                className="invisible col-start-1 row-start-1 select-none"
              >
                <p className="font-semibold text-ink">{REPLY_SUBJECT}</p>
                <p className="mt-2 text-ink">{REPLY_BODY}</p>
              </div>

              {/* Visible typed reply */}
              <div className="col-start-1 row-start-1" aria-label={FULL_REPLY}>
                <p className="font-semibold text-ink">
                  {visibleSubject}
                  {isTyping && displayedChars <= REPLY_SUBJECT.length ? (
                    <span
                      aria-hidden="true"
                      className="ml-0.5 inline-block h-3.5 w-0.5 translate-y-0.5 bg-green"
                    />
                  ) : null}
                </p>
                {displayedChars > REPLY_SUBJECT.length ? (
                  <p className="mt-2 text-ink">
                    {visibleBody}
                    {isTyping ? (
                      <span
                        aria-hidden="true"
                        className="ml-0.5 inline-block h-3.5 w-0.5 translate-y-0.5 bg-green"
                      />
                    ) : null}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Footer chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-bg px-4 py-3 sm:px-5">
          <Badge variant="neutral">Used 20 credits</Badge>
          <Badge variant="tint" className="tabular-nums">
            {displayedCredits} credits
          </Badge>
        </div>
      </div>
    </TiltSurface>
  );
}
