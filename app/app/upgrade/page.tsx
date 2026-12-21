import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { PlansView } from "@/components/dashboard/plans-view";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured, isPaymentsEnabled } from "@/lib/env";
import { getUserPaymentHistory, type PaymentHistoryItem } from "@/lib/payments";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";

export const metadata: Metadata = {
  title: "Plans",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function UpgradePage() {
  const paymentsEnabled = isPaymentsEnabled();
  let paymentHistory: PaymentHistoryItem[] = [];

  if (isClerkConfigured && isDatabaseConfigured()) {
    try {
      const { userId } = await auth();
      if (userId) {
        const dbUser = await ensureDbUserForClerkUser(userId);
        paymentHistory = await getUserPaymentHistory(dbUser.id);
      }
    } catch {
      paymentHistory = [];
    }
  }

  return (
    <PlansView
      paymentsEnabled={paymentsEnabled}
      paymentHistory={paymentHistory}
    />
  );
}
