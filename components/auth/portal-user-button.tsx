"use client";

import { UserButton } from "@clerk/nextjs";
import { User } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePortalClerkAppearance } from "@/components/auth/use-portal-clerk-appearance";

export function PortalUserButton({
  clerkConfigured,
}: {
  clerkConfigured: boolean;
}) {
  const appearance = usePortalClerkAppearance();

  if (!clerkConfigured) {
    return <Skeleton className="size-9 rounded-full" />;
  }

  return (
    <UserButton
      appearance={appearance}
      userProfileProps={{ appearance }}
      fallback={<Skeleton className="size-9 rounded-full" />}
    >
      <UserButton.MenuItems>
        <UserButton.Link
          label="Account"
          labelIcon={<User className="size-4" strokeWidth={1.75} />}
          href="/app/account"
        />
      </UserButton.MenuItems>
    </UserButton>
  );
}
