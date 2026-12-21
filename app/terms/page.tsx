import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell } from "@/components/legal/policy-shell";

export const metadata: Metadata = {
  title: "Terms of Use (Draft)",
  description:
    "Plain-language draft terms for using Portal, credits and paid plans.",
};

export default function TermsPage() {
  return (
    <PolicyShell
      title="Terms of Use"
      subtitle="Plain-language terms for using Portal, your credits and paid plans."
    >
      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">1. Using Portal</h2>
        <p className="text-muted">
          Portal gives you access to four AI assistants for writing, business,
          images and audio. You are responsible for reviewing generated results
          before publishing, sending or relying on them for business or legal
          decisions.
        </p>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">2. Your account</h2>
        <p className="text-muted">
          Sign-in is handled through Clerk. You are responsible for keeping your
          sign-in credentials safe and for activity under your account.
        </p>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">
          3. Plans, credits and payments
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            Portal offers a Free plan and paid Starter and Pro plans. Credit
            costs are shown before running a task.
          </li>
          <li>
            Credits are reserved before a task runs and refunded automatically
            if a generation fails.
          </li>
          <li>
            Paid plans are billed in naira through Paystack. Portal never stores
            your payment card details.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">4. Acceptable use</h2>
        <p className="text-muted">
          Do not use Portal to break the law, abuse the service, bypass credit
          limits or run automated scraping against the app.
        </p>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">
          5. Privacy and deleting your account
        </h2>
        <p className="text-muted">
          You can read how we handle your data in our{" "}
          <Link
            href="/privacy"
            className="font-medium text-green underline-offset-4 hover:underline"
          >
            Privacy Policy
          </Link>
          . You can download your data or permanently delete your account at any
          time from your Account page.
        </p>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">6. Contact</h2>
        <p className="text-muted">
          Questions about these draft terms? Contact:{" "}
          <span className="font-medium text-ink">
            [Contact email placeholder — to be added before launch]
          </span>
          .
        </p>
      </section>
    </PolicyShell>
  );
}
