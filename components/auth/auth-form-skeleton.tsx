import { Skeleton } from "@/components/ui/skeleton";

export function AuthFormSkeleton() {
  return (
    <div
      className="flex w-full flex-col gap-4"
      aria-busy="true"
      aria-label="Loading authentication form"
    >
      <Skeleton className="h-11 w-full rounded-[12px]" />

      <div className="flex items-center gap-3 py-1">
        <Skeleton className="h-px flex-1 rounded-none" />
        <Skeleton className="h-3 w-6" />
        <Skeleton className="h-px flex-1 rounded-none" />
      </div>

      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-full rounded-[12px]" />
      </div>

      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-12 w-full rounded-[12px]" />
      </div>

      <Skeleton className="mt-1 h-12 w-full rounded-[12px]" />
    </div>
  );
}
