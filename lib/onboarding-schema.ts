import { z } from "zod";

export const ASSISTANT_IDS = ["quill", "ledger", "lumen", "echo"] as const;
export type AssistantId = (typeof ASSISTANT_IDS)[number];

export const TONE_OPTIONS = [
  { value: "plain-english", label: "Plain English" },
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "bold", label: "Bold" },
  { value: "nigerian-style", label: "Nigerian style" },
] as const;

export const TONE_VALUES = [
  "plain-english",
  "professional",
  "friendly",
  "bold",
  "nigerian-style",
] as const;

export type BrandTone = (typeof TONE_VALUES)[number];

export const DEFAULT_BRAND_TONE: BrandTone = "plain-english";

export const selectedAssistantsSchema = z
  .array(z.enum(ASSISTANT_IDS))
  .min(1, "Pick at least one assistant to continue.")
  .transform((items) => Array.from(new Set(items)));

export const brandProfileSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Enter your business or personal name.")
    .max(80, "Keep the name under 80 characters."),
  whatYouDo: z
    .string()
    .trim()
    .min(5, "Describe what you do in one short line.")
    .max(160, "Keep this under 160 characters."),
  audience: z
    .string()
    .trim()
    .min(2, "Tell us who your audience is.")
    .max(120, "Keep your audience under 120 characters."),
  tone: z.enum(TONE_VALUES, {
    message: "Pick a tone for your assistants.",
  }),
});

export type BrandProfileInput = z.infer<typeof brandProfileSchema>;

export const onboardingPayloadSchema = z.discriminatedUnion("skipBrandProfile", [
  z.object({
    selectedAssistants: selectedAssistantsSchema,
    skipBrandProfile: z.literal(true),
  }),
  z.object({
    selectedAssistants: selectedAssistantsSchema,
    skipBrandProfile: z.literal(false),
    brandProfile: brandProfileSchema,
  }),
]);

export type OnboardingPayload = z.infer<typeof onboardingPayloadSchema>;
