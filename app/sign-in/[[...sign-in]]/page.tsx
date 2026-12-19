import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AuthShell } from "@/components/auth/auth-shell";
import { PortalSignIn } from "@/components/auth/clerk-auth-forms";
import { isClerkConfigured } from "@/lib/clerk";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Portal to continue with your AI assistants.",
};

export default async function SignInPage() {
  if (isClerkConfigured) {
    const { userId } = await auth();
    if (userId) {
      redirect("/dashboard");
    }
  }

  return (
    <AuthShell
      mode="sign-in"
      heading="Welcome back"
      subheading="Sign in to continue with your assistants."
    >
      <PortalSignIn clerkConfigured={isClerkConfigured} />
    </AuthShell>
  );
}
