import type { Metadata } from "next";
import { PlansView } from "@/components/dashboard/plans-view";
import { isPaymentsEnabled } from "@/lib/env";

export const metadata: Metadata = {
  title: "Plans",
  robots: {
    index: false,
    follow: false,
  },
};

export default function UpgradePage() {
  const paymentsEnabled = isPaymentsEnabled();
  return <PlansView paymentsEnabled={paymentsEnabled} />;
}
