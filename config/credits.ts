export const CREDITS_TIMEZONE = "Africa/Lagos" as const;

export const PLAN_IDS = ["free", "starter", "pro"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface PlanCreditsConfig {
  id: PlanId;
  name: string;
  priceNgn: number;
  priceLabel: string;
  monthlyBaseCredits: number;
  monthlyBonusCredits: number;
  monthlyTotalCredits: number;
  summary: string;
}

/**
 * Single source of truth for plan prices and monthly credit grants.
 */
export const PLAN_CREDITS: Record<PlanId, PlanCreditsConfig> = {
  free: {
    id: "free",
    name: "Free",
    priceNgn: 0,
    priceLabel: "NGN 0",
    monthlyBaseCredits: 400,
    monthlyBonusCredits: 0,
    monthlyTotalCredits: 400,
    summary: "400 credits a month",
  },
  starter: {
    id: "starter",
    name: "Starter",
    priceNgn: 2500,
    priceLabel: "NGN 2,500",
    monthlyBaseCredits: 1500,
    monthlyBonusCredits: 500,
    monthlyTotalCredits: 2000,
    summary: "1,500 credits + 500 bonus",
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceNgn: 10000,
    priceLabel: "NGN 10,000",
    monthlyBaseCredits: 10500,
    monthlyBonusCredits: 700,
    monthlyTotalCredits: 11200,
    summary: "10,500 credits + 700 bonus",
  },
};

/**
 * Credit costs per tool. Every cost is shown before running.
 * Failed generations are refunded and cost the user nothing.
 */
export const TOOL_COSTS = {
  // Text tools (Quill & Ledger light tasks)
  email: 20,
  blog: 20,
  caption: 20,
  script: 20,
  customer_reply: 20,
  translator: 20,
  summarizer: 20,
  marketing_strategy: 20,
  resume: 20,
  ad_copy: 20,
  text_general: 20,

  // Business heavy documents (Ledger)
  business_plan: 40,
  pitch_deck: 40,

  // Image tools (Lumen)
  picture_creator: 60,
  logo_designer: 60,
  photo_editor: 60,

  // Audio and video tools (Echo)
  voiceover: 80,
  music: 150,
  video: 500,
} as const;

export type ToolCostKey = keyof typeof TOOL_COSTS;

/**
 * Free Echo taste rules (separate from credits).
 * Pro users have full Echo access and do not consume the free taste.
 */
export const ECHO_TASTE_CONFIG = {
  voiceMonthlyLimit: 2,
  voiceMaxSeconds: 30,
  videoLifetimeLimit: 1,
  videoMaxSeconds: 5,
  videoWatermark: true,
  /**
   * Global monthly caps across all free/starter users, tracked in app_counters.
   * When a cap is reached, that taste kind is paused for everyone until next month.
   */
  globalMonthlyVoiceCap: 500,
  globalMonthlyVideoCap: 200,
  globalCapKeyPrefix: "echo_taste_global",
  pausedMessage:
    "Free Echo previews are full for this month. They will be back next month.",
} as const;

export type EchoTasteKind = "voice" | "video";

export function getGlobalEchoTasteCounterKey(
  kind: EchoTasteKind,
  monthKey: string
): string {
  return `${ECHO_TASTE_CONFIG.globalCapKeyPrefix}:${kind}:${monthKey}`;
}

export function getMonthlyGrantReferenceId(monthKey: string): string {
  return `grant:${monthKey}`;
}

export function getMonthlyBonusReferenceId(monthKey: string): string {
  return `bonus:${monthKey}`;
}

export function getRefundReferenceId(originalReferenceId: string): string {
  return `refund:${originalReferenceId}`;
}

/**
 * Formats a Date into YYYY-MM using Africa/Lagos timezone.
 */
export function getLagosMonthKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CREDITS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;

  if (!year || !month) {
    throw new Error("Could not compute current Africa/Lagos billing month.");
  }

  return `${year}-${month}`;
}

/**
 * Returns the UTC Date representing the start of the given YYYY-MM month in Africa/Lagos (UTC+1, no DST).
 */
export function getLagosMonthBounds(monthKey: string): {
  periodStart: Date;
  periodEnd: Date;
} {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    throw new Error(`Invalid month key: ${monthKey}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month number in key: ${monthKey}`);
  }

  // Nigeria (Africa/Lagos) is permanently UTC+01:00 (no daylight saving time).
  const periodStart = new Date(Date.UTC(year, month - 1, 1, -1, 0, 0, 0));
  const periodEnd = new Date(Date.UTC(year, month, 1, -1, 0, 0, 0));

  return { periodStart, periodEnd };
}
