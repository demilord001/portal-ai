import type { ToolCostKey } from "@/config/credits";

export type ModelProvider = "google" | "groq";
export type ModelTier = "fast" | "balanced" | "strong";

export interface TextModelConfig {
  id: string;
  provider: ModelProvider;
  label: string;
  inputUsdPer1M: number;
  outputUsdPer1M: number;
  freeTierAvailable: boolean;
  freeTierNotes: string;
}

export interface TierModelPair {
  models: TextModelConfig[];
  primary: TextModelConfig;
  fallback: TextModelConfig;
}

export interface ImageModelConfig {
  id: string;
  provider: ModelProvider;
  label: string;
  pricePer1KImageUsd: number;
  pricePer2KImageUsd: number;
  inputUsdPer1M: number;
  imageOutputUsdPer1M: number;
  freeTierAvailable: boolean;
  freeTierNotes: string;
}

/**
 * Single source of truth for AI providers and model tiers.
 * OpenAI models are intentionally excluded.
 */
export const TEXT_MODEL_TIERS: Record<ModelTier, TierModelPair> = {
  fast: {
    models: [
      {
        id: "openai/gpt-oss-20b",
        provider: "groq",
        label: "GPT-OSS 20B (Groq)",
        inputUsdPer1M: 0.0,
        outputUsdPer1M: 0.0,
        freeTierAvailable: true,
        freeTierNotes: "Available on Groq free tier (rate-limited by RPM/TPM/TPD).",
      },
      {
        id: "gemini-3.5-flash-lite",
        provider: "google",
        label: "Gemini 3.5 Flash-Lite",
        inputUsdPer1M: 0.3,
        outputUsdPer1M: 2.5,
        freeTierAvailable: true,
        freeTierNotes:
          "Free of charge on Google AI Studio Free Tier (subject to project RPM/TPM/RPD limits; content may be used to improve Google products).",
      },
      {
        id: "gemini-2.5-flash-lite",
        provider: "google",
        label: "Gemini 2.5 Flash-Lite",
        inputUsdPer1M: 0.1,
        outputUsdPer1M: 0.4,
        freeTierAvailable: true,
        freeTierNotes:
          "Free of charge on Google AI Studio Free Tier (subject to project RPM/TPM/RPD limits).",
      },
    ],
    primary: {
      id: "gemini-3.5-flash-lite",
      provider: "google",
      label: "Gemini 3.5 Flash-Lite",
      inputUsdPer1M: 0.3,
      outputUsdPer1M: 2.5,
      freeTierAvailable: true,
      freeTierNotes:
        "Free of charge on Google AI Studio Free Tier (subject to project RPM/TPM/RPD limits; content may be used to improve Google products).",
    },
    fallback: {
      id: "gemini-2.5-flash-lite",
      provider: "google",
      label: "Gemini 2.5 Flash-Lite",
      inputUsdPer1M: 0.1,
      outputUsdPer1M: 0.4,
      freeTierAvailable: true,
      freeTierNotes:
        "Free of charge on Google AI Studio Free Tier (subject to project RPM/TPM/RPD limits).",
    },
  },
  balanced: {
    models: [
      {
        id: "openai/gpt-oss-120b",
        provider: "groq",
        label: "GPT-OSS 120B (Groq)",
        inputUsdPer1M: 0.0,
        outputUsdPer1M: 0.0,
        freeTierAvailable: true,
        freeTierNotes: "Available on Groq free tier (rate-limited by RPM/TPM/TPD).",
      },
      {
        id: "gemini-3.8-flash",
        provider: "google",
        label: "Gemini 3.8 Flash",
        inputUsdPer1M: 0.75,
        outputUsdPer1M: 3.75,
        freeTierAvailable: true,
        freeTierNotes:
          "Introductory $0.75/$3.75 per 1M tokens through Dec 31, 2026 ($1.50/$7.50 standard starting Jan 1, 2027). Free Tier available in AI Studio.",
      },
      {
        id: "gemini-2.5-flash",
        provider: "google",
        label: "Gemini 2.5 Flash",
        inputUsdPer1M: 0.3,
        outputUsdPer1M: 2.5,
        freeTierAvailable: true,
        freeTierNotes:
          "Free of charge on Google AI Studio Free Tier (subject to project RPM/TPM/RPD limits).",
      },
    ],
    primary: {
      id: "gemini-3.8-flash",
      provider: "google",
      label: "Gemini 3.8 Flash",
      inputUsdPer1M: 0.75,
      outputUsdPer1M: 3.75,
      freeTierAvailable: true,
      freeTierNotes:
        "Introductory $0.75/$3.75 per 1M tokens through Dec 31, 2026 ($1.50/$7.50 standard starting Jan 1, 2027). Free Tier available in AI Studio.",
    },
    fallback: {
      id: "gemini-2.5-flash",
      provider: "google",
      label: "Gemini 2.5 Flash",
      inputUsdPer1M: 0.3,
      outputUsdPer1M: 2.5,
      freeTierAvailable: true,
      freeTierNotes:
        "Free of charge on Google AI Studio Free Tier (subject to project RPM/TPM/RPD limits).",
    },
  },
  strong: {
    models: [
      {
        id: "openai/gpt-oss-120b",
        provider: "groq",
        label: "GPT-OSS 120B (Groq)",
        inputUsdPer1M: 0.0,
        outputUsdPer1M: 0.0,
        freeTierAvailable: true,
        freeTierNotes: "Available on Groq free tier (rate-limited by RPM/TPM/TPD).",
      },
      {
        id: "gemini-3.1-pro-preview",
        provider: "google",
        label: "Gemini 3.1 Pro Preview",
        inputUsdPer1M: 2.0,
        outputUsdPer1M: 12.0,
        freeTierAvailable: false,
        freeTierNotes:
          "Paid tier only ($2.00/$12.00 per 1M tokens <= 200k). Falls back to Gemini 3.8 Flash when unavailable.",
      },
      {
        id: "gemini-3.8-flash",
        provider: "google",
        label: "Gemini 3.8 Flash",
        inputUsdPer1M: 0.75,
        outputUsdPer1M: 3.75,
        freeTierAvailable: true,
        freeTierNotes:
          "Fallback for strong tier when Pro is unavailable or rate-limited.",
      },
    ],
    primary: {
      id: "gemini-3.1-pro-preview",
      provider: "google",
      label: "Gemini 3.1 Pro Preview",
      inputUsdPer1M: 2.0,
      outputUsdPer1M: 12.0,
      freeTierAvailable: false,
      freeTierNotes:
        "Paid tier only ($2.00/$12.00 per 1M tokens <= 200k). Falls back to Gemini 3.8 Flash when unavailable.",
    },
    fallback: {
      id: "gemini-3.8-flash",
      provider: "google",
      label: "Gemini 3.8 Flash",
      inputUsdPer1M: 0.75,
      outputUsdPer1M: 3.75,
      freeTierAvailable: true,
      freeTierNotes:
        "Fallback for strong tier when Pro is unavailable or rate-limited.",
    },
  },
};

/**
 * Returns the ordered candidate models for a tier according to providerOrder
 * (defaulting to ["groq", "google"]).
 */
export function getModelsForTier(
  tier: ModelTier,
  providerOrder: ModelProvider[] = ["groq", "google"]
): TextModelConfig[] {
  const models = TEXT_MODEL_TIERS[tier].models;
  const ordered: TextModelConfig[] = [];
  for (const provider of providerOrder) {
    for (const model of models) {
      if (model.provider === provider) {
        ordered.push(model);
      }
    }
  }
  return ordered;
}

export const IMAGE_MODELS: {
  primary: ImageModelConfig;
  fallback: ImageModelConfig;
} = {
  primary: {
    id: "gemini-nano-banana-2.1",
    provider: "google",
    label: "Gemini Nano Banana 2.1",
    pricePer1KImageUsd: 0.0336,
    pricePer2KImageUsd: 0.0504,
    inputUsdPer1M: 1.5,
    imageOutputUsdPer1M: 30.0,
    freeTierAvailable: false,
    freeTierNotes:
      "Paid tier only ($30/1M image tokens = $0.0336 per 1K image).",
  },
  fallback: {
    id: "gemini-3.1-flash-image",
    provider: "google",
    label: "Gemini 3.1 Flash Image",
    pricePer1KImageUsd: 0.067,
    pricePer2KImageUsd: 0.101,
    inputUsdPer1M: 0.5,
    imageOutputUsdPer1M: 60.0,
    freeTierAvailable: false,
    freeTierNotes:
      "Paid tier only ($60/1M image tokens = $0.067 per 1K image).",
  },
};

const FAST_TASKS = new Set<ToolCostKey>([
  "caption",
  "customer_reply",
  "summarizer",
]);

const STRONG_TASKS = new Set<ToolCostKey>([
  "business_plan",
  "pitch_deck",
  "marketing_strategy",
]);

/**
 * Picks the model tier automatically based on the task.
 * - Short tasks (captions, customer replies, summaries) -> fast
 * - Business plans, pitch decks, marketing strategies -> strong
 * - Emails, blog posts, scripts, ad copy, resumes, translations -> balanced
 */
export function routeModelTier(task: ToolCostKey): ModelTier {
  if (FAST_TASKS.has(task)) return "fast";
  if (STRONG_TASKS.has(task)) return "strong";
  return "balanced";
}
