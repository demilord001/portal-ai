import { clerkClient } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import {
  ASSISTANT_IDS,
  brandProfileSchema,
  type AssistantId,
  type BrandProfileInput,
  type OnboardingPayload,
} from "@/lib/onboarding-schema";

export interface UserProfileState {
  onboardingComplete: boolean;
  selectedAssistants: AssistantId[];
  brandProfile: BrandProfileInput | null;
  firstName: string | null;
  fullName: string | null;
}

function parseSelectedAssistants(value: unknown): AssistantId[] {
  if (!Array.isArray(value)) return [];
  const valid = new Set<AssistantId>(ASSISTANT_IDS);
  return value.filter(
    (item): item is AssistantId =>
      typeof item === "string" && valid.has(item as AssistantId)
  );
}

function parseBrandProfile(value: unknown): BrandProfileInput | null {
  const parsed = brandProfileSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/**
 * Reads onboarding status and saved brand profile from Clerk metadata.
 * Section 6 will swap this storage backend to Neon Postgres without changing callers.
 */
export async function getUserProfile(
  userId: string
): Promise<UserProfileState> {
  if (!isClerkConfigured) {
    return {
      onboardingComplete: false,
      selectedAssistants: [],
      brandProfile: null,
      firstName: null,
      fullName: null,
    };
  }

  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const publicMeta = user.publicMetadata as Record<string, unknown>;
  const privateMeta = user.privateMetadata as Record<string, unknown>;
  const fullName =
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.username ||
    null;

  return {
    onboardingComplete: publicMeta?.onboardingComplete === true,
    selectedAssistants: parseSelectedAssistants(publicMeta?.selectedAssistants),
    brandProfile: parseBrandProfile(privateMeta?.brandProfile),
    firstName: user.firstName ?? null,
    fullName,
  };
}

/**
 * Validates and persists onboarding completion, selected assistants, and optional brand profile.
 */
export async function saveOnboardingProfile(
  userId: string,
  payload: OnboardingPayload
): Promise<void> {
  if (!isClerkConfigured) {
    throw new Error("Authentication is not configured.");
  }

  const client = await clerkClient();
  await client.users.updateUserMetadata(userId, {
    publicMetadata: {
      onboardingComplete: true,
      selectedAssistants: payload.selectedAssistants,
    },
    privateMetadata: {
      brandProfile: payload.skipBrandProfile ? null : payload.brandProfile,
    },
  });
}

/**
 * Updates the saved brand profile in Clerk privateMetadata without altering onboarding flags.
 */
export async function saveBrandProfile(
  userId: string,
  brandProfile: BrandProfileInput
): Promise<void> {
  if (!isClerkConfigured) {
    throw new Error("Authentication is not configured.");
  }

  const client = await clerkClient();
  await client.users.updateUserMetadata(userId, {
    privateMetadata: {
      brandProfile,
    },
  });
}
