import type { ToolCostKey } from "@/config/credits";

export const AI_USER_HOURLY_LIMIT = 30;
export const AI_USER_HOURLY_LIMIT_MESSAGE =
  "You have reached the 30 requests per hour limit. Please wait a little while before sending another message.";

export const AI_GLOBAL_DAILY_CAP = 2000;
export const AI_GLOBAL_DAILY_CAP_MESSAGE =
  "Portal is busy right now, please try again soon";

export const AI_TEXT_TIMEOUT_MS = 45_000;
export const AI_IMAGE_TIMEOUT_MS = 90_000;

export const AI_MAX_CONVERSATION_HISTORY_MESSAGES = 12;

export const AI_DEFAULT_MAX_INPUT_CHARS = 8_000;
export const AI_DEFAULT_MAX_OUTPUT_TOKENS = 2_048;

export const AI_TOOL_LIMITS: Record<
  ToolCostKey,
  { maxInputChars: number; maxOutputTokens: number }
> = {
  // Quill & fast/balanced text
  caption: { maxInputChars: 4_000, maxOutputTokens: 1_200 },
  customer_reply: { maxInputChars: 6_000, maxOutputTokens: 1_000 },
  summarizer: { maxInputChars: 16_000, maxOutputTokens: 1_500 },
  email: { maxInputChars: 8_000, maxOutputTokens: 1_600 },
  blog: { maxInputChars: 10_000, maxOutputTokens: 3_000 },
  script: { maxInputChars: 8_000, maxOutputTokens: 2_400 },
  translator: { maxInputChars: 12_000, maxOutputTokens: 2_400 },
  text_general: { maxInputChars: 8_000, maxOutputTokens: 2_048 },

  // Ledger
  ad_copy: { maxInputChars: 6_000, maxOutputTokens: 1_600 },
  resume: { maxInputChars: 16_000, maxOutputTokens: 2_800 },
  marketing_strategy: { maxInputChars: 12_000, maxOutputTokens: 3_800 },
  business_plan: { maxInputChars: 14_000, maxOutputTokens: 4_500 },
  pitch_deck: { maxInputChars: 14_000, maxOutputTokens: 4_000 },

  // Lumen
  picture_creator: { maxInputChars: 4_000, maxOutputTokens: 600 },
  logo_designer: { maxInputChars: 4_000, maxOutputTokens: 600 },
  photo_editor: { maxInputChars: 4_000, maxOutputTokens: 600 },

  // Echo (Section 9)
  voiceover: { maxInputChars: 4_000, maxOutputTokens: 600 },
  music: { maxInputChars: 2_000, maxOutputTokens: 600 },
  video: { maxInputChars: 2_000, maxOutputTokens: 600 },
};

export function getToolLimits(tool: ToolCostKey): {
  maxInputChars: number;
  maxOutputTokens: number;
} {
  return (
    AI_TOOL_LIMITS[tool] ?? {
      maxInputChars: AI_DEFAULT_MAX_INPUT_CHARS,
      maxOutputTokens: AI_DEFAULT_MAX_OUTPUT_TOKENS,
    }
  );
}
