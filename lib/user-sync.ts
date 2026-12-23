import "server-only";
import { cache } from "react";
import { clerkClient } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { getDb, users } from "@/db";
import { isClerkConfigured } from "@/lib/clerk";
import {
  ensureUser,
  getCreditsSummary,
  type CreditsSummary,
} from "@/lib/credits";
import { isDatabaseConfigured } from "@/lib/env";

export interface CreditsLoadResult {
  summary: CreditsSummary | null;
  error: string | null;
}

/**
 * Resolves the signed-in Clerk user's primary email and ensures their Portal
 * database row and free plan exist.
 */
export async function ensureDbUserForClerkUser(clerkUserId: string) {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.clerkUserId, clerkUserId))
      .limit(1);
    if (existing) {
      return existing;
    }
  }

  if (!isClerkConfigured) {
    throw new Error("Authentication is not configured.");
  }

  const client = await clerkClient();
  const clerkUser = await client.users.getUser(clerkUserId);

  const primaryEmail =
    clerkUser.emailAddresses.find(
      (entry) => entry.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    "";

  if (!primaryEmail) {
    throw new Error("Your account is missing an email address.");
  }

  return ensureUser(clerkUserId, primaryEmail);
}

/**
 * Resolves the signed-in Clerk user's primary email, ensures their Portal
 * database row and free plan exist, and returns their live credits summary
 * (lazily issuing the current Africa/Lagos monthly grant if needed).
 */
export async function syncAndGetCreditsForClerkUser(
  clerkUserId: string
): Promise<CreditsSummary> {
  const dbUser = await ensureDbUserForClerkUser(clerkUserId);
  return getCreditsSummary(dbUser.id);
}

/**
 * Request-memoized loader for Server Components (layout + page share one fetch).
 */
export const loadCreditsForRequest = cache(
  async (clerkUserId: string): Promise<CreditsLoadResult> => {
    if (!isClerkConfigured) {
      return { summary: null, error: "Authentication is not configured." };
    }

    if (!isDatabaseConfigured()) {
      return { summary: null, error: "Database is not configured yet." };
    }

    try {
      const summary = await syncAndGetCreditsForClerkUser(clerkUserId);
      return { summary, error: null };
    } catch {
      return {
        summary: null,
        error: "We could not load your credits right now. Please try again.",
      };
    }
  }
);
