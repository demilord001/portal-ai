import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isClerkConfigured } from "@/lib/clerk";

function isProtectedPath(pathname: string): boolean {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/app" ||
    pathname.startsWith("/app/") ||
    pathname === "/billing" ||
    pathname.startsWith("/billing/") ||
    pathname === "/onboarding" ||
    pathname.startsWith("/onboarding/")
  );
}

function isAuthPath(pathname: string): boolean {
  return (
    pathname === "/sign-in" ||
    pathname.startsWith("/sign-in/") ||
    pathname === "/sign-up" ||
    pathname.startsWith("/sign-up/")
  );
}

export default isClerkConfigured
  ? clerkMiddleware(async (auth, req) => {
      const { pathname } = req.nextUrl;

      if (pathname === "/") {
        const { userId } = await auth();
        if (userId) {
          return NextResponse.redirect(new URL("/app", req.url));
        }
      }

      if (isProtectedPath(pathname)) {
        const { userId } = await auth();
        if (!userId) {
          const signInUrl = new URL("/sign-in", req.url);
          signInUrl.searchParams.set("redirect_url", req.url);
          return NextResponse.redirect(signInUrl);
        }
      }

      if (isAuthPath(pathname)) {
        const { userId } = await auth();
        if (userId) {
          return NextResponse.redirect(new URL("/app", req.url));
        }
      }

      return NextResponse.next();
    })
  : () => NextResponse.next();

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html|css|js|gif|svg|jpg|jpeg|png|woff|woff2|ico|csv|docx|xlsx|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
