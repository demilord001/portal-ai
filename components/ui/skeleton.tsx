import * as React from "react";
import { cn } from "@/lib/cn";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("portal-skeleton rounded-[8px]", className)}
      {...props}
    />
  );
}

export interface SkeletonTextProps extends React.ComponentProps<"div"> {
  lines?: number;
}

function SkeletonText({ lines = 3, className, ...props }: SkeletonTextProps) {
  return (
    <div
      data-slot="skeleton-text"
      aria-hidden="true"
      className={cn("flex flex-col gap-2.5", className)}
      {...props}
    >
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          className={cn(
            "h-3.5 rounded-[6px]",
            index === lines - 1 && lines > 1 ? "w-3/4" : "w-full"
          )}
        />
      ))}
    </div>
  );
}

function SkeletonCard({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton-card"
      aria-hidden="true"
      className={cn(
        "flex flex-col gap-4 rounded-[16px] border border-line bg-surface p-5",
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-2/5 rounded-[6px]" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <SkeletonText lines={3} />
      <div className="pt-1">
        <Skeleton className="h-10 w-28 rounded-[12px]" />
      </div>
    </div>
  );
}

export { Skeleton, SkeletonText, SkeletonCard };
