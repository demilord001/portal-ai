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

const serverEnvSchema = z.object({
  DATABASE_URL: postgresUrlSchema,
  DATABASE_URL_UNPOOLED: postgresUrlSchema.optional(),
  PAYMENTS_ENABLED: paymentsEnabledSchema,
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
    PAYMENTS_ENABLED: process.env.PAYMENTS_ENABLED || undefined,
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
