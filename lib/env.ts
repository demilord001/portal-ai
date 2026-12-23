import { z } from "zod";

const postgresUrlSchema = z
  .string()
  .trim()
  .min(1, "DATABASE_URL is missing.")
  .refine(
    (value) =>
      value.startsWith("postgres://") || value.startsWith("postgresql://"),
    "DATABASE_URL must be a valid PostgreSQL connection string."
  )
  .refine(
    (value) =>
      !value.includes("placeholder") && !value.includes("your_password"),
    "DATABASE_URL is still set to a placeholder value."
  );

const optionalUrlSchema = z.string().trim().url().optional();

const paymentsEnabledSchema = z
  .enum(["true", "false"])
  .default("false");

const paystackSecretKeySchema = z
  .string()
  .trim()
  .min(1, "PAYSTACK_SECRET_KEY is missing.")
  .refine(
    (value) => value.startsWith("sk_"),
    "PAYSTACK_SECRET_KEY must be a valid Paystack secret key."
  );

const aiProviderOrderSchema = z
  .enum(["groq,gemini", "gemini,groq"])
  .default("groq,gemini");

const serverEnvSchema = z.object({
  DATABASE_URL: postgresUrlSchema,
  DATABASE_URL_UNPOOLED: postgresUrlSchema.optional(),
  GEMINI_API_KEY: z.string().trim().min(1).optional(),
  GROQ_API_KEY: z.string().trim().min(1).optional(),
  AI_PROVIDER_ORDER: aiProviderOrderSchema,
  BLOB_READ_WRITE_TOKEN: z.string().trim().min(1).optional(),
  PAYMENTS_ENABLED: paymentsEnabledSchema,
  PAYSTACK_SECRET_KEY: paystackSecretKeySchema.optional(),
  CLERK_SECRET_KEY: z.string().trim().min(1).optional(),
  NEXT_PUBLIC_APP_URL: optionalUrlSchema,
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().trim().min(1).optional(),
  NEXT_PUBLIC_CLERK_SIGN_IN_URL: z.string().trim().min(1).optional(),
  NEXT_PUBLIC_CLERK_SIGN_UP_URL: z.string().trim().min(1).optional(),
  NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL: z
    .string()
    .trim()
    .min(1)
    .optional(),
  NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL: z
    .string()
    .trim()
    .min(1)
    .optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function readRawEnv(): Record<string, string | undefined> {
  return {
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED || undefined,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || undefined,
    GROQ_API_KEY: process.env.GROQ_API_KEY || undefined,
    AI_PROVIDER_ORDER: process.env.AI_PROVIDER_ORDER || undefined,
    BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN || undefined,
    PAYMENTS_ENABLED: process.env.PAYMENTS_ENABLED || undefined,
    PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY || undefined,
    CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY || undefined,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || undefined,
    NEXT_PUBLIC_CLERK_SIGN_IN_URL:
      process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL || undefined,
    NEXT_PUBLIC_CLERK_SIGN_UP_URL:
      process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL || undefined,
    NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL:
      process.env.NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL || undefined,
    NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL:
      process.env.NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL || undefined,
  };
}

/**
 * Returns whether paid plans/payments are enabled on the server.
 * Defaults to false unless PAYMENTS_ENABLED is explicitly "true".
 */
export function isPaymentsEnabled(): boolean {
  const raw = process.env.PAYMENTS_ENABLED;
  const parsed = paymentsEnabledSchema.safeParse(raw);
  return parsed.success && parsed.data === "true";
}

/**
 * Validates that PAYSTACK_SECRET_KEY matches the current NODE_ENV:
 * - "sk_live_" is forbidden when NODE_ENV !== "production"
 * - "sk_test_" is forbidden when NODE_ENV === "production"
 */
export function assertPaystackKeyMatchesNodeEnv(key: string): void {
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd && key.startsWith("sk_live_")) {
    throw new Error(
      "PAYSTACK_SECRET_KEY cannot use a live key (sk_live_) when NODE_ENV is not production."
    );
  }
  if (isProd && key.startsWith("sk_test_")) {
    throw new Error(
      "PAYSTACK_SECRET_KEY cannot use a test key (sk_test_) when NODE_ENV is production."
    );
  }
}

/**
 * Validates Paystack environment configuration at server startup.
 * Fails loudly if a live/test key mismatches NODE_ENV.
 */
export function validatePaystackStartupEnv(): void {
  const raw = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!raw) return;
  assertPaystackKeyMatchesNodeEnv(raw);
}

/**
 * Checks whether PAYSTACK_SECRET_KEY is configured without throwing or logging secrets.
 */
export function isPaystackConfigured(): boolean {
  return paystackSecretKeySchema.safeParse(process.env.PAYSTACK_SECRET_KEY)
    .success;
}

/**
 * Returns a validated PAYSTACK_SECRET_KEY. Error messages never include the secret value.
 */
export function getPaystackSecretKey(): string {
  const parsed = paystackSecretKeySchema.safeParse(
    process.env.PAYSTACK_SECRET_KEY
  );
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "PAYSTACK_SECRET_KEY is invalid."
    );
  }
  assertPaystackKeyMatchesNodeEnv(parsed.data);
  return parsed.data;
}

/**
 * Checks whether DATABASE_URL is present and valid without throwing or logging secrets.
 */
export function isDatabaseConfigured(): boolean {
  return postgresUrlSchema.safeParse(process.env.DATABASE_URL).success;
}

/**
 * Returns a validated DATABASE_URL. Error messages never include the secret value.
 */
export function getDatabaseUrl(): string {
  const parsed = postgresUrlSchema.safeParse(process.env.DATABASE_URL);
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "DATABASE_URL is invalid."
    );
  }
  return parsed.data;
}

/**
 * Checks whether GEMINI_API_KEY is configured without throwing or logging secrets.
 */
export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

/**
 * Returns a validated GEMINI_API_KEY. Error messages never include the secret value.
 */
export function getGeminiApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new Error("GEMINI_API_KEY is missing.");
  }
  return key;
}

/**
 * Checks whether GROQ_API_KEY is configured without throwing or logging secrets.
 */
export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

/**
 * Returns a validated GROQ_API_KEY. Error messages never include the secret value.
 */
export function getGroqApiKey(): string {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) {
    throw new Error("GROQ_API_KEY is missing.");
  }
  return key;
}

export type AiProviderOrder = "groq,gemini" | "gemini,groq";

/**
 * Returns the configured AI provider order. Defaults to "groq,gemini".
 */
export function getAiProviderOrder(): ("groq" | "google")[] {
  const raw = process.env.AI_PROVIDER_ORDER?.trim().toLowerCase();
  if (raw === "gemini,groq") {
    return ["google", "groq"];
  }
  return ["groq", "google"];
}

/**
 * Checks whether BLOB_READ_WRITE_TOKEN is configured without throwing or logging secrets.
 */
export function isBlobStorageConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

/**
 * Validates and returns the full server environment object.
 * Error messages list invalid variable names only, never their values.
 */
export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(readRawEnv());
  if (!parsed.success) {
    const names = Array.from(
      new Set(
        parsed.error.issues.map((issue) => String(issue.path[0] ?? "ENV"))
      )
    );
    throw new Error(
      `Invalid or missing environment variables: ${names.join(", ")}.`
    );
  }
  return parsed.data;
}
