import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { getDb, users } from "@/db";
import {
  getUserAccountExportFromDb,
  type AccountDbExport,
} from "@/lib/account-db";
import { isClerkConfigured } from "@/lib/clerk";
import type { AssistantId, BrandProfileInput } from "@/lib/onboarding-schema";
import { getUserProfile } from "@/lib/profile";

export {
  checkAndIncrementExportRateLimit,
  deleteUserDataByClerkId,
  EXPORT_RATE_LIMIT_PER_HOUR,
  getUserAccountExportFromDb,
  type AccountDbExport,
  type ExportRateLimitResult,
} from "@/lib/account-db";

export interface UserDataExportPayload {
  exportedAt: string;
  service: "Portal";
  profile: {
    name: string | null;
    email: string | null;
    onboardingComplete: boolean;
    selectedAssistants: AssistantId[];
  };
  brandProfile: BrandProfileInput | null;
  plan: AccountDbExport["plan"];
  creditLedger: AccountDbExport["creditLedger"];
  payments: AccountDbExport["payments"];
}

/**
 * Builds the complete JSON export for the authenticated Clerk user.
 */
export async function buildUserDataExport(
  clerkUserId: string
): Promise<UserDataExportPayload> {
  if (!isClerkConfigured) {
    throw new Error("Authentication is not configured.");
  }

  const client = await clerkClient();
  const [clerkUser, profile] = await Promise.all([
    client.users.getUser(clerkUserId),
    getUserProfile(clerkUserId),
  ]);

  const primaryEmail =
    clerkUser.emailAddresses.find(
      (entry) => entry.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    null;

  const db = getDb();
  const [dbUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.clerkUserId, clerkUserId))
    .limit(1);

  const dbExport = dbUser
    ? await getUserAccountExportFromDb(dbUser.id)
    : {
        user: null,
        plan: null,
        creditLedger: [],
        payments: [],
      };

  return {
    exportedAt: new Date().toISOString(),
    service: "Portal",
    profile: {
      name: profile.fullName,
      email: primaryEmail ?? dbExport.user?.email ?? null,
      onboardingComplete: profile.onboardingComplete,
      selectedAssistants: profile.selectedAssistants,
    },
    brandProfile: profile.brandProfile,
    plan: dbExport.plan,
    creditLedger: dbExport.creditLedger,
    payments: dbExport.payments,
  };
}
