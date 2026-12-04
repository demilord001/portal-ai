import * as React from "react";
import { cn } from "@/lib/cn";

export interface LogoProps {
  size?: number;
  withWordmark?: boolean;
  className?: string;
}

export function Logo({
  size = 32,
  withWordmark = false,
  className,
}: LogoProps) {
  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={withWordmark ? undefined : "img"}
      aria-label={withWordmark ? undefined : "Portal"}
      aria-hidden={withWordmark ? true : undefined}
      className="shrink-0"
    >
      <circle
        cx="16"
        cy="16"
        r="11"
        strokeWidth="5"
        className="stroke-ink"
      />
      <circle cx="16" cy="16" r="4" className="fill-green" />
    </svg>
  );

  if (!withWordmark) {
    return <span className={cn("inline-flex items-center", className)}>{mark}</span>;
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {mark}
      <span className="font-sans text-[20px] leading-none font-bold tracking-[-0.02em] text-ink">
        Portal
      </span>
    </span>
  );
}
