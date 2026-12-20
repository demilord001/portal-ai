import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export default function AppNotFound() {
  return (
    <div className="flex flex-1 flex-col items-start justify-center py-8">
      <Card className="w-full max-w-md gap-4 p-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
            Page not found
          </h1>
          <p className="text-sm leading-[1.55] text-muted">
            This page does not exist in your workspace.
          </p>
        </div>

        <div>
          <Link
            href="/app"
            className={cn(
              buttonVariants({ variant: "primary", size: "sm" }),
              "portal-press"
            )}
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
