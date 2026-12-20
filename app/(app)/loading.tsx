import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function AppGroupLoading() {
  return (
    <main
      className="portal-container flex flex-col gap-6 py-10"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <Skeleton className="h-9 w-44" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </main>
  );
}
