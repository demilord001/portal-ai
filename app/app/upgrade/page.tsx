import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Plans",
  robots: {
    index: false,
    follow: false,
  },
};

export default function UpgradePlaceholderPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink sm:text-[34px]">
          Plans
        </h1>
        <p className="text-base leading-[1.55] text-muted">
          Plans and payments arrive in the next update.
        </p>
      </div>

      <Card className="max-w-lg gap-4 p-6">
        <p className="text-sm leading-[1.55] text-muted">
          You are currently on the Free plan with 400 credits a month. Starter
          and Pro upgrades with Paystack billing will be available here soon.
        </p>

        <div>
          <Link
            href="/app"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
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
