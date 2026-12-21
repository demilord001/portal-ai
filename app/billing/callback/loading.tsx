import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function BillingCallbackLoading() {
  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="portal-container flex h-16 items-center justify-between gap-4">
          <Skeleton className="h-7 w-24" />
          <div className="flex items-center gap-2">
            <Skeleton className="size-9 rounded-[12px]" />
            <Skeleton className="size-9 rounded-full" />
          </div>
        </div>
      </header>

      <main className="portal-container py-10 sm:py-14">
        <Card className="mx-auto flex w-full max-w-lg flex-col gap-5 p-6 sm:p-8">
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
      </main>
    </div>
  );
}
