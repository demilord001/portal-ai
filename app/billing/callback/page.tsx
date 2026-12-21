import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { PortalUserButton } from "@/components/auth/portal-user-button";
import { BillingCallbackView } from "@/components/billing/billing-callback-view";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { isClerkConfigured } from "@/lib/clerk";

export const metadata: Metadata = {
  title: "Confirming payment",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function BillingCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  if (isClerkConfigured) {
    const { userId } = await auth();
    if (!userId) {
      redirect("/sign-in");
    }
  }

  const resolved = await searchParams;
  const reference =
    resolved.reference?.trim() || resolved.trxref?.trim() || null;

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="portal-container flex h-16 items-center justify-between gap-4">
          <Link
            href="/app"
            className="inline-flex items-center rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
            aria-label="Portal dashboard"
          >
            <Logo size={28} withWordmark />
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <PortalUserButton clerkConfigured={isClerkConfigured} />
          </div>
        </div>
      </header>

      <main className="portal-container py-10 sm:py-14">
        <BillingCallbackView reference={reference} />
      </main>
    </div>
  );
}
