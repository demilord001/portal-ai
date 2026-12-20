import { PLAN_CREDITS, PLAN_IDS, type PlanId } from "@/config/credits";

export type { PlanId };

export interface PlanDetails {
  id: PlanId;
  name: string;
  priceNgn: number;
  priceLabel: string;
  priceSuffix: string;
  secondaryPriceLabel: string | null;
  monthlyBaseCredits: number;
  monthlyBonusCredits: number;
  monthlyTotalCredits: number;
  creditsSummary: string;
  description: string;
  features: string[];
  highlighted: boolean;
}

export interface BillingFaqItem {
  id: string;
  question: string;
  answer: string;
}

const PLAN_EXTRAS: Record<
  PlanId,
  {
    priceSuffix: string;
    secondaryPriceLabel: string | null;
    description: string;
    features: string[];
    highlighted: boolean;
  }
> = {
  free: {
    priceSuffix: "",
    secondaryPriceLabel: null,
    description: "Try Portal at no cost with a monthly credit allowance.",
    features: [
      "Quill, Ledger and Lumen",
      "One saved brand profile",
      "WhatsApp-ready results",
      "Quick refine buttons",
      "A few voice requests a month",
      "Small Echo free taste (2 voice samples a month and 1 short video clip)",
      "Limited launch kit use",
    ],
    highlighted: false,
  },
  starter: {
    priceSuffix: "a month",
    secondaryPriceLabel: "$5 and 5 euros",
    description: "For regular work, saved projects and finished documents.",
    features: [
      "Everything in Free",
      "Unlimited voice input",
      "Finished files (PDF, Word)",
      "Guided templates",
      "Projects",
      "Small content calendar (about one week of posts at a time)",
      "More launch kit use",
    ],
    highlighted: false,
  },
  pro: {
    priceSuffix: "a month",
    secondaryPriceLabel: "$11 and 11 euros",
    description: "For full access across all four assistants, including Echo.",
    features: [
      "Everything in Starter",
      "Full Echo (voiceover, music, video, audio and video translation)",
      "Full month content calendar",
      "PowerPoint decks",
      "Full launch kits",
      "Multiple brand profiles",
      "Priority generation",
    ],
    highlighted: true,
  },
};

function buildPlanDetails(id: PlanId): PlanDetails {
  const creditConfig = PLAN_CREDITS[id];
  const extra = PLAN_EXTRAS[id];

  const creditsSummary =
    creditConfig.monthlyBonusCredits > 0
      ? `${creditConfig.monthlyBaseCredits.toLocaleString()} credits plus ${creditConfig.monthlyBonusCredits.toLocaleString()} bonus`
      : `${creditConfig.monthlyBaseCredits.toLocaleString()} credits a month`;

  return {
    id: creditConfig.id,
    name: creditConfig.name,
    priceNgn: creditConfig.priceNgn,
    priceLabel: creditConfig.priceLabel,
    priceSuffix: extra.priceSuffix,
    secondaryPriceLabel: extra.secondaryPriceLabel,
    monthlyBaseCredits: creditConfig.monthlyBaseCredits,
    monthlyBonusCredits: creditConfig.monthlyBonusCredits,
    monthlyTotalCredits: creditConfig.monthlyTotalCredits,
    creditsSummary,
    description: extra.description,
    features: extra.features,
    highlighted: extra.highlighted,
  };
}

/**
 * Single source of truth for plan display details, pricing copy and features.
 * Credit numbers and naira prices are derived directly from config/credits.ts.
 */
export const PLANS_DETAIL: Record<PlanId, PlanDetails> = {
  free: buildPlanDetails("free"),
  starter: buildPlanDetails("starter"),
  pro: buildPlanDetails("pro"),
};

export const PLAN_LIST: PlanDetails[] = PLAN_IDS.map((id) => PLANS_DETAIL[id]);

export const SECONDARY_CURRENCY_NOTE = "Dollar and euro payments coming soon";

export const BILLING_FAQS: BillingFaqItem[] = [
  {
    id: "how-credits-work",
    question: "How do credits work?",
    answer:
      "Every task uses a set number of credits, and the cost is shown before you run it. Text tasks cost 20 credits, business plans and pitch decks cost 40, images cost 60, voiceover costs 80, music costs 150 and video costs 500.",
  },
  {
    id: "failed-generations",
    question: "Do failed generations cost credits?",
    answer:
      "No. Failed generations never cost credits. If a run fails, any reserved credits are refunded to your balance automatically.",
  },
  {
    id: "when-plan-ends",
    question: "What happens when a paid plan ends?",
    answer:
      "When a paid plan ends, your account moves back to Free. Your saved work, brand profile and history stay right where they are.",
  },
  {
    id: "renewal",
    question: "Will I be charged automatically every month?",
    answer:
      "No. Plans will be one-time 30-day payments with no automatic renewal at first. You only pay again when you choose to renew.",
  },
  {
    id: "when-open",
    question: "When will paid plans open?",
    answer:
      "Paid plans are not open yet. Payments will launch in naira first, with dollar and euro payments following later. You can keep using Portal free in the meantime.",
  },
];
