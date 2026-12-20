import {
  PLAN_CREDITS,
  type PlanCreditsConfig,
  type PlanId,
} from "@/config/credits";

export type { PlanId };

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

function toPlanConfig(config: PlanCreditsConfig): PlanConfig {
  return {
    id: config.id,
    name: config.name,
    priceLabel: config.priceLabel,
    priceNgn: config.priceNgn,
    baseCredits: config.monthlyBaseCredits,
    bonusCredits: config.monthlyBonusCredits,
    totalCredits: config.monthlyTotalCredits,
    summary: config.summary,
  };
}

/**
 * Plan metadata derived from the single credits config (config/credits.ts).
 */
export const PLANS: Record<PlanId, PlanConfig> = {
  free: toPlanConfig(PLAN_CREDITS.free),
  starter: toPlanConfig(PLAN_CREDITS.starter),
  pro: toPlanConfig(PLAN_CREDITS.pro),
};

export interface UserPlanSnapshot {
  plan: PlanConfig;
  creditsRemaining: number;
  creditsTotal: number;
}
