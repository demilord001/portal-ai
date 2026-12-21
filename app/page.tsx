import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  BookmarkCheck,
  Briefcase,
  Check,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  PenLine,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AccountDeletedBanner } from "@/components/landing/account-deleted-banner";
import { HeroChatDemo } from "@/components/landing/hero-chat-demo";
import { LandingHeader } from "@/components/landing/landing-header";
import { Reveal } from "@/components/landing/reveal";
import { SubscriptionConsolidation } from "@/components/landing/subscription-consolidation";
import { TiltSurface } from "@/components/landing/tilt-surface";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: {
    absolute: "Portal: four unique assistants, in one light fast app.",
  },
  description:
    "Write emails, plan your business, make images and record voiceovers, all from one app. Pay in Naira(NGN), Dollar(USD) and Euros(EUR) by bank transfer or card.",
  openGraph: {
    title: "Portal: four unique assistants, in one light fast app.",
    description:
      "Write emails, plan your business, make images and record voiceovers, all from one app. Pay in Naira(NGN), Dollar(USD) and Euros(EUR) by bank transfer or card.",
    type: "website",
    locale: "en_NG",
    siteName: "Portal",
  },
  twitter: {
    card: "summary_large_image",
    title: "Portal: four unique assistants, in one light fast app.",
    description:
      "Write emails, plan your business, make images and record voiceovers, all from one app. Pay in Naira(NGN), Dollar(USD) and Euros(EUR) by bank transfer or card.",
  },
};

const ASSISTANTS = [
  {
    name: "Quill.ai",
    promise: "For anything you need to write.",
    description:
      "Emails, blog posts, captions, scripts, translations and summaries.",
    icon: PenLine,
    badge: null,
  },
  {
    name: "Ledger.ai",
    promise: "For your business and your career.",
    description:
      "Business plans, pitch decks, customer reply, marketing ideas, resumes and ad copy.",
    icon: Briefcase,
    badge: null,
  },
  {
    name: "Lumen.ai",
    promise: "For pictures and logos.",
    description:
      "Create images, design logos and edit photos. Ask for changes like make it greener until it looks right.",
    icon: ImageIcon,
    badge: null,
  },
  {
    name: "Echo.ai",
    promise: "For voice, music and video.",
    description:
      "Voiceovers, music, videos, and translation of audio and video.",
    icon: AudioLines,
    badge: "Pro",
  },
] as const;

const BENEFITS = [
  {
    title: "Saved brand profile",
    description:
      "Tell Portal about your business once and every assistant uses it.",
    icon: BookmarkCheck,
  },
  {
    title: "Ready for WhatsApp",
    description: "Share results in one tap.",
    icon: MessageCircle,
  },
  {
    title: "Quick refine buttons",
    description: "Shorter, more formal, try again.",
    icon: SlidersHorizontal,
  },
  {
    title: "Talk instead of type",
    description: "Use your voice to express your requests.",
    icon: Mic,
  },
  {
    title: "Finished files",
    description: "Get PDF and Word files, and PowerPoint decks all at once on Pro.",
    icon: FileText,
  },
  {
    title: "You see the cost first",
    description:
      "Credits are shown before you run anything, and failed runs cost nothing.",
    icon: ShieldCheck,
  },
] as const;

const STEPS = [
  {
    number: "1",
    title: "Sign up",
    description: "Use Google or your email.",
  },
  {
    number: "2",
    title: "Pick an assistant",
    description: "Say what you need in plain words.",
  },
  {
    number: "3",
    title: "Top up when credits run out",
    description: "Pay in naira, dollar or euros.",
  },
] as const;

const PLANS = [
  {
    name: "Free",
    badge: null,
    price: "₦0",
    credits: "400 credits",
    features: [
      "Quill.ai, Ledger.ai and Lumen.ai",
      "One saved brand profile",
      "WhatsApp-ready results",
      "Quick refine buttons",
      "A few voice requests a month",
    ],
    cta: "Get started free",
    ctaVariant: "outline" as const,
    highlighted: false,
  },
  {
    name: "Starter",
    badge: "Popular",
    price: "₦2,500",
    credits: "1,500 credits + 500 bonus",
    features: [
      "Everything in Free",
      "Unlimited voice input",
      "PDF and Word files",
      "Guided templates",
      "Projects",
      "A one week content calendar",
    ],
    cta: "Choose Starter",
    ctaVariant: "primary" as const,
    highlighted: true,
  },
  {
    name: "Pro",
    badge: null,
    price: "₦10,000",
    credits: "10,500 credits + 700 bonus",
    features: [
      "Everything in Starter",
      "Echo.ai for voice, music and video",
      "Full month content calendar",
      "PowerPoint decks",
      "Launch kits",
      "Several brand profiles",
      "Priority generation",
    ],
    cta: "Choose Pro",
    ctaVariant: "outline" as const,
    highlighted: false,
  },
] as const;

const FAQ_ITEMS = [
  {
    question: "What is a credit?",
    answer:
      "Each request uses credits. You see the cost before it runs, and failed runs are not charged.",
  },
  {
    question: "Do I need a card to start?",
    answer: "No. Sign up free and you get 400 credits every month.",
  },
  {
    question: "How do I pay?",
    answer: "In naira, dollar, euro. By bank transfer or card.",
  },
  {
    question: "What happens when my credits run out?",
    answer:
      "Wait for the monthly reset on the free plan, or upgrade any time.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-bg text-ink">
      <LandingHeader />

      <React.Suspense fallback={null}>
        <AccountDeletedBanner />
      </React.Suspense>

      <main>
        {/* Hero */}
        <section className="portal-container pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="flex flex-col items-start gap-5">
              <Badge variant="tint">
                Ultimate access to next gen assistants
              </Badge>

              <h1 className="max-w-xl text-ink">
                Four unique assistants. One light, fast app.
              </h1>

              <p className="max-w-lg text-base leading-[1.6] text-muted sm:text-[17px]">
                Write emails, plan your business, make images and record
                voiceovers, all from one app. Pay in naira by bank transfer or
                card.
              </p>

              <div className="flex flex-col items-start gap-2.5 pt-1">
                <Link
                  href="/sign-up"
                  className={cn(
                    buttonVariants({ variant: "primary", size: "md" }),
                    "portal-press"
                  )}
                >
                  Get started free
                  <ArrowRight
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
                <p className="text-xs leading-[1.5] text-muted sm:text-sm">
                  No card needed to start. You get 400 free credits every month.
                </p>
              </div>
            </div>

            <HeroChatDemo />
          </div>
        </section>

        {/* The four assistants */}
        <section
          aria-labelledby="assistants-heading"
          className="border-t border-line py-16 sm:py-20"
        >
          <div className="portal-container flex flex-col gap-8">
            <Reveal className="flex max-w-2xl flex-col gap-2.5">
              <h2 id="assistants-heading">The four assistants</h2>
              <p className="text-base text-muted">
                Each has its own chat. Type what you need and it does the work.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ASSISTANTS.map((assistant, index) => {
                const Icon = assistant.icon;
                return (
                  <Reveal
                    key={assistant.name}
                    delayMs={index * 65}
                    className="h-full"
                  >
                    <TiltSurface className="h-full">
                      <Card className="h-full justify-between">
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
                              aria-hidden="true"
                            >
                              <Icon className="size-5" strokeWidth={1.75} />
                            </span>
                            {assistant.badge ? (
                              <Badge variant="green">{assistant.badge}</Badge>
                            ) : null}
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <h3 className="text-[20px] font-bold tracking-[-0.02em] text-ink">
                              {assistant.name}
                            </h3>
                            <p className="text-sm font-medium text-ink">
                              {assistant.promise}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm leading-[1.55] text-muted">
                          {assistant.description}
                        </p>
                      </Card>
                    </TiltSurface>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* One app instead of several subscriptions */}
        <section
          aria-labelledby="consolidation-heading"
          className="border-t border-line py-16 sm:py-20"
        >
          <div className="portal-container flex flex-col gap-8">
            <Reveal className="flex max-w-2xl flex-col gap-2.5">
              <h2 id="consolidation-heading">
                One app instead of several subscriptions
              </h2>
              <p className="text-base leading-[1.6] text-muted">
                A writing tool, an image tool, a voice tool and a business plan
                tool usually mean separate subscriptions, often in dollars.
                Portal puts them in one app and you pay in naira.
              </p>
            </Reveal>

            <Reveal delayMs={80}>
              <SubscriptionConsolidation />
            </Reveal>
          </div>
        </section>

        {/* What you get */}
        <section
          aria-labelledby="benefits-heading"
          className="border-t border-line py-16 sm:py-20"
        >
          <div className="portal-container flex flex-col gap-8">
            <Reveal>
              <h2 id="benefits-heading">What you get</h2>
            </Reveal>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BENEFITS.map((item, index) => {
                const Icon = item.icon;
                return (
                  <Reveal
                    key={item.title}
                    delayMs={index * 55}
                    className="h-full"
                  >
                    <Card className="portal-card-lift h-full gap-3">
                      <span
                        className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
                        aria-hidden="true"
                      >
                        <Icon className="size-5" strokeWidth={1.75} />
                      </span>
                      <div className="flex flex-col gap-1">
                        <h3 className="text-base font-semibold text-ink">
                          {item.title}
                        </h3>
                        <p className="text-sm leading-[1.55] text-muted">
                          {item.description}
                        </p>
                      </div>
                    </Card>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          aria-labelledby="how-heading"
          className="border-t border-line py-16 sm:py-20"
        >
          <div className="portal-container flex flex-col gap-8">
            <Reveal>
              <h2 id="how-heading">How it works</h2>
            </Reveal>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <Reveal
                  key={step.number}
                  delayMs={index * 70}
                  className="h-full"
                >
                  <Card className="portal-card-lift h-full gap-3">
                    <span className="flex size-9 items-center justify-center rounded-[8px] border border-line bg-bg text-sm font-bold text-green tabular-nums">
                      {step.number}
                    </span>
                    <div className="flex flex-col gap-1">
                      <h3 className="text-lg font-bold text-ink">
                        {step.title}
                      </h3>
                      <p className="text-sm leading-[1.55] text-muted">
                        {step.description}
                      </p>
                    </div>
                  </Card>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section
          id="pricing"
          aria-labelledby="pricing-heading"
          className="bg-navy py-16 text-navy-ink sm:py-20"
        >
          <div className="portal-container flex flex-col gap-8">
            <Reveal className="flex max-w-2xl flex-col gap-2.5">
              <h2 id="pricing-heading" className="text-navy-ink">
                Pricing
              </h2>
              <p className="text-base text-navy-muted">
                Start free. When your credits run out, upgrade and pay in naira.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {PLANS.map((plan, index) => (
                <Reveal
                  key={plan.name}
                  delayMs={index * 70}
                  className="h-full"
                >
                  <Card
                    className={cn(
                      "portal-card-lift h-full justify-between",
                      plan.highlighted ? "border-green" : "border-line"
                    )}
                  >
                    <div className="flex flex-col gap-5">
                      <CardHeader>
                        <CardTitle>{plan.name}</CardTitle>
                        <CardDescription>{plan.credits}</CardDescription>
                        {plan.badge ? (
                          <CardAction>
                            <Badge variant="green">{plan.badge}</Badge>
                          </CardAction>
                        ) : null}
                      </CardHeader>

                      <CardContent className="flex flex-col gap-5">
                        <p className="text-3xl font-bold tracking-[-0.025em] text-ink tabular-nums">
                          {plan.price}{" "}
                          <span className="text-sm font-normal text-muted">
                            /month
                          </span>
                        </p>

                        <ul className="flex flex-col gap-2.5 text-sm text-ink">
                          {plan.features.map((feature) => (
                            <li
                              key={feature}
                              className="flex items-start gap-2.5"
                            >
                              <Check
                                className="mt-0.5 size-4 shrink-0 text-green"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </div>

                    <CardFooter className="mt-2">
                      <Link
                        href="/sign-up"
                        className={cn(
                          buttonVariants({
                            variant: plan.ctaVariant,
                            size: "md",
                          }),
                          "portal-press w-full"
                        )}
                      >
                        {plan.cta}
                      </Link>
                    </CardFooter>
                  </Card>
                </Reveal>
              ))}
            </div>

            <p className="text-sm text-navy-muted">
              USD and EUR available.
            </p>
          </div>
        </section>

        {/* Questions (FAQ) */}
        <section
          aria-labelledby="faq-heading"
          className="border-t border-line py-16 sm:py-20"
        >
          <div className="portal-container flex flex-col gap-8">
            <Reveal>
              <h2 id="faq-heading">Questions</h2>
            </Reveal>

            <div className="flex max-w-3xl flex-col gap-3">
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.question}
                  className="portal-faq-item rounded-[16px] border border-line bg-surface"
                >
                  <summary className="portal-faq-summary flex cursor-pointer items-center justify-between gap-4 rounded-[16px] p-5 text-base font-semibold text-ink select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="portal-faq-chevron size-4 shrink-0 text-muted"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="border-t border-line px-5 py-4 text-sm leading-[1.6] text-muted">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final call */}
        <section
          aria-labelledby="final-cta-heading"
          className="border-t border-line py-16 sm:py-20"
        >
          <div className="portal-container">
            <Reveal>
              <Card className="flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-10">
                <div className="flex flex-col gap-2">
                  <h2 id="final-cta-heading">Try it free.</h2>
                  <p className="text-base text-muted">
                    Made in Nigeria. Pay by bank transfer or card.
                  </p>
                </div>

                <Link
                  href="/sign-up"
                  className={cn(
                    buttonVariants({ variant: "primary", size: "md" }),
                    "portal-press shrink-0"
                  )}
                >
                  Get started free
                  <ArrowRight
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </Card>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface py-10">
        <div className="portal-container flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-2">
            <Logo size={24} withWordmark />
            <p className="text-sm text-muted">Portal. Made in Nigeria.</p>
          </div>

          <nav
            aria-label="Footer links"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted"
          >
            <Link
              href="#pricing"
              className="rounded-[6px] py-1 transition-colors hover:text-ink"
            >
              Pricing
            </Link>
            <Link
              href="/terms"
              className="rounded-[6px] py-1 transition-colors hover:text-ink"
            >
              Terms
            </Link>
            <Link
              href="/privacy"
              className="rounded-[6px] py-1 transition-colors hover:text-ink"
            >
              Privacy
            </Link>
            <a
              href="#contact"
              className="rounded-[6px] py-1 transition-colors hover:text-ink"
            >
              Contact
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
