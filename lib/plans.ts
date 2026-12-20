export type PlanId = "free" | "starter" | "pro";

export interface PlanConfig {
  id: PlanId;
  name: string;
  priceLabel: string;
  priceNgn: number;
  baseCredits: number;
  bonusCredits: number;
  totalCredits: number;
  summary: string;
}

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    priceLabel: "NGN 0",
    priceNgn: 0,
    baseCredits: 400,
    bonusCredits: 0,
    totalCredits: 400,
    summary: "400 credits a month",
  },
  starter: {
    id: "starter",
    name: "Starter",
    priceLabel: "NGN 2,500",
    priceNgn: 2500,
    baseCredits: 1500,
    bonusCredits: 500,
    totalCredits: 2000,
    summary: "1,500 credits + 500 bonus",
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceLabel: "NGN 10,000",
    priceNgn: 10000,
    baseCredits: 10500,
    bonusCredits: 700,
    totalCredits: 11200,
    summary: "10,500 credits + 700 bonus",
  },
};

export interface UserPlanSnapshot {
  plan: PlanConfig;
  creditsRemaining: number;
  creditsTotal: number;
}

/**
 * TODO(section-6): Replace this placeholder with real plan and credit ledger
 * data from Neon Postgres.
 */
export function getPlaceholderUserPlan(): UserPlanSnapshot {
  const plan = PLANS.free;
  return {
    plan,
    creditsRemaining: 400,
    creditsTotal: plan.totalCredits,
  };
}
