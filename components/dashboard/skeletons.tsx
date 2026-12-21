import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonCard, SkeletonText } from "@/components/ui/skeleton";

export function AppHomeSkeleton() {
  return (
    <div
      className="flex flex-col gap-8"
      aria-busy="true"
      aria-label="Loading workspace"
    >
      {/* Greeting */}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-56 max-w-full" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>

      {/* Credits status card */}
      <Card className="gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-44" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
        <div className="flex flex-wrap gap-3 border-t border-line pt-3">
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
      </Card>

      {/* Assistant cards */}
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-36" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>

      {/* Starter prompt chips */}
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-32" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-10 w-60 rounded-[12px]" />
          <Skeleton className="h-10 w-52 rounded-[12px]" />
          <Skeleton className="h-10 w-64 rounded-[12px]" />
          <Skeleton className="h-10 w-48 rounded-[12px]" />
        </div>
      </div>

      {/* Brand profile card */}
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-9 rounded-[12px]" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-10 w-24 rounded-[12px]" />
        </div>
        <div className="border-t border-line pt-4">
          <SkeletonText lines={2} />
        </div>
      </Card>
    </div>
  );
}

export function AssistantChatSkeleton() {
  return (
    <div
      className="flex flex-1 flex-col justify-between gap-6"
      aria-busy="true"
      aria-label="Loading assistant"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line pb-5">
        <Skeleton className="size-10 rounded-[12px]" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
      </div>

      {/* Empty state */}
      <div className="flex flex-1 flex-col justify-center py-4">
        <Card className="mx-auto w-full max-w-2xl gap-5 p-6">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-40" />
            <SkeletonText lines={2} />
          </div>
          <div className="flex flex-col gap-2.5">
            <Skeleton className="h-3.5 w-28" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-10 w-56 rounded-[12px]" />
              <Skeleton className="h-10 w-48 rounded-[12px]" />
              <Skeleton className="h-10 w-60 rounded-[12px]" />
            </div>
          </div>
        </Card>
      </div>

      {/* Composer */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 rounded-[16px] border border-line bg-surface p-3">
          <Skeleton className="size-10 rounded-[12px]" />
          <Skeleton className="h-10 flex-1 rounded-[12px]" />
          <Skeleton className="size-10 rounded-[12px]" />
        </div>
        <Skeleton className="h-3.5 w-28" />
      </div>
    </div>
  );
}

export function EchoLockedSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Loading Echo.ai"
    >
      <div className="flex items-center gap-3 border-b border-line pb-5">
        <Skeleton className="size-10 rounded-[12px]" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-52 max-w-full" />
        </div>
      </div>

      <Card className="gap-4 p-6">
        <Skeleton className="h-5 w-36" />
        <SkeletonText lines={2} />
        <div className="flex flex-col gap-2 pt-2">
          <Skeleton className="h-10 w-full rounded-[12px]" />
          <Skeleton className="h-10 w-full rounded-[12px]" />
          <Skeleton className="h-10 w-full rounded-[12px]" />
        </div>
      </Card>

      <Card className="gap-4 p-6">
        <Skeleton className="h-6 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
        <Skeleton className="h-12 w-32 rounded-[12px]" />
      </Card>
    </div>
  );
}

export function UpgradeSkeleton() {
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
              <Skeleton className="h-6 w-20" />
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-9 w-36" />
                <Skeleton className="h-4 w-44" />
              </div>
              <SkeletonText lines={2} />
              <div className="flex flex-col gap-2.5 border-t border-line pt-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/5" />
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

export function AccountSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Loading account"
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>

      {[0, 1, 2, 3, 4, 5].map((index) => (
        <Card key={index} className="gap-4 p-6">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-[12px]" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          </div>
          <div className="border-t border-line pt-4">
            <SkeletonText lines={2} />
          </div>
        </Card>
      ))}
    </div>
  );
}
