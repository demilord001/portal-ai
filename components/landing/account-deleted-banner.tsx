"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, X } from "lucide-react";

export function AccountDeletedBanner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDeleted = searchParams.get("deleted") === "1";

  if (!isDeleted) {
    return null;
  }

  return (
    <div
      role="status"
      className="border-b border-green/25 bg-tint text-ink"
    >
      <div className="portal-container flex items-center justify-between gap-3 py-3 text-sm">
        <div className="flex items-center gap-2.5">
          <CheckCircle2
            className="size-4 shrink-0 text-green"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>Your Portal account and data have been deleted.</span>
        </div>
        <button
          type="button"
          aria-label="Dismiss message"
          onClick={() => router.replace("/")}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
        >
          <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
