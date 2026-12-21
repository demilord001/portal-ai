import type { Metadata } from "next";
import { PolicyShell } from "@/components/legal/policy-shell";

export const metadata: Metadata = {
  title: "Privacy Policy (Draft)",
  description:
    "Plain-language draft privacy policy explaining what data Portal collects and how you can download or delete it.",
};

export default function PrivacyPage() {
  return (
    <PolicyShell
      title="Privacy Policy"
      subtitle="How Portal handles your account details, brand profile, prompts and payment records."
    >
      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">1. What data we collect</h2>
        <p className="text-muted">
          When you use Portal, we only store the information needed to run your
          workspace:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            <strong className="font-semibold text-ink">Account details:</strong>{" "}
            Your name, email address and sign-in identifiers provided through
            Clerk.
          </li>
          <li>
            <strong className="font-semibold text-ink">Brand profile:</strong>{" "}
            The business or personal name, description, audience and tone you
            choose to save so the assistants match your style.
          </li>
          <li>
            <strong className="font-semibold text-ink">
              Prompts and generated results:
            </strong>{" "}
            The requests you send to Portal assistants and the outputs they
            create for you.
          </li>
          <li>
            <strong className="font-semibold text-ink">
              Credit and payment records:
            </strong>{" "}
            Your current plan, credit ledger entries (monthly grants, usage
            charges and refunds) and payment references.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">
          2. Services Portal uses
        </h2>
        <p className="text-muted">
          Portal relies on trusted third-party services to run the product:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            <strong className="font-semibold text-ink">Clerk</strong> for
            authentication and account sign-in.
          </li>
          <li>
            <strong className="font-semibold text-ink">Neon</strong> for our
            Postgres database.
          </li>
          <li>
            <strong className="font-semibold text-ink">
              [AI provider to be added]
            </strong>{" "}
            for generating text, business plans, images and audio.
          </li>
          <li>
            <strong className="font-semibold text-ink">Paystack</strong> for
            processing naira payments.
          </li>
          <li>
            <strong className="font-semibold text-ink">File storage</strong> for
            storing generated images and audio files.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">
          3. Payment card details
        </h2>
        <p className="text-muted">
          Portal never sees or stores your payment card number, CVV, bank PIN or
          account credentials. All card and bank transfer payments are processed
          directly by Paystack, and Portal only stores the payment reference,
          plan, amount and status.
        </p>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">
          4. Downloading or deleting your data
        </h2>
        <p className="text-muted">
          You stay in control of your data from the{" "}
          <strong className="font-semibold text-ink">Account</strong> page
          inside Portal:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            <strong className="font-semibold text-ink">
              Download my data:
            </strong>{" "}
            Exports a JSON file containing your profile, brand profile, plan,
            credit ledger and payment records.
          </li>
          <li>
            <strong className="font-semibold text-ink">
              Delete my account:
            </strong>{" "}
            Permanently removes your Portal database records and deletes your
            sign-in account. This cannot be undone.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-lg font-bold text-ink">5. Contact</h2>
        <p className="text-muted">
          Questions about this draft privacy policy? Contact:{" "}
          <span className="font-medium text-ink">
            [Contact email placeholder — to be added before launch]
          </span>
          .
        </p>
      </section>
    </PolicyShell>
  );
}
