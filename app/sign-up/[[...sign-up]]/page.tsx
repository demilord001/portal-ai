import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AuthShell } from "@/components/auth/auth-shell";
import { PortalSignUp } from "@/components/auth/clerk-auth-forms";
import { isClerkConfigured } from "@/lib/clerk";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create your account",
  description:
    "Create your free Portal account and get 400 free credits every month.",
};

export default async function SignUpPage() {
  if (isClerkConfigured) {
    const { userId } = await auth();
    if (userId) {
      redirect("/dashboard");
    }
  }

  return (
    <AuthShell
      mode="sign-up"
      heading="Create your account"
      subheading="400 free credits every month. No card needed."
    >
      <PortalSignUp clerkConfigured={isClerkConfigured} />
    </AuthShell>
  );
}
