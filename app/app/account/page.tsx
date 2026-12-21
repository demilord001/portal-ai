import type { Metadata } from "next";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { AccountView } from "@/components/dashboard/account-view";
import { isClerkConfigured } from "@/lib/clerk";
import type { BrandProfileInput } from "@/lib/onboarding-schema";
import { getUserProfile } from "@/lib/profile";

export const metadata: Metadata = {
  title: "Account",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  let name: string | null = null;
  let email: string | null = null;
  let brandProfile: BrandProfileInput | null = null;

  if (isClerkConfigured) {
    const { userId } = await auth();
    if (userId) {
      const client = await clerkClient();
      const [clerkUser, profile] = await Promise.all([
        client.users.getUser(userId),
        getUserProfile(userId),
      ]);

      name = profile.fullName;
      email =
        clerkUser.emailAddresses.find(
          (entry) => entry.id === clerkUser.primaryEmailAddressId
        )?.emailAddress ??
        clerkUser.emailAddresses[0]?.emailAddress ??
        null;
      brandProfile = profile.brandProfile;
    }
  }

  return (
    <AccountView
      name={name}
      email={email}
      initialBrandProfile={brandProfile}
      clerkConfigured={isClerkConfigured}
    />
  );
}
