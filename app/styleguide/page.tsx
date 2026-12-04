import type { Metadata } from "next";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CreditCard,
  Plus,
  Search,
  Settings,
  XCircle,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Skeleton, SkeletonCard, SkeletonText } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: {
    index: false,
    follow: false,
  },
};

const COLOR_SWATCHES = [
  { name: "bg", usage: "bg-bg", hexLight: "#f6f5f1", hexDark: "#0d1117", swatchClass: "bg-bg" },
  { name: "surface", usage: "bg-surface", hexLight: "#ffffff", hexDark: "#151b23", swatchClass: "bg-surface" },
  { name: "ink", usage: "text-ink", hexLight: "#101b2d", hexDark: "#eef0f2", swatchClass: "bg-ink" },
  { name: "muted", usage: "text-muted", hexLight: "#5b6472", hexDark: "#9aa3af", swatchClass: "bg-muted" },
  { name: "line", usage: "border-line", hexLight: "#e3e1d8", hexDark: "#27303b", swatchClass: "bg-line" },
  { name: "green", usage: "bg-green", hexLight: "#0e7a55", hexDark: "#2fa57a", swatchClass: "bg-green" },
  { name: "green-ink", usage: "text-green-ink", hexLight: "#ffffff", hexDark: "#07130e", swatchClass: "bg-green-ink" },
  { name: "tint", usage: "bg-tint", hexLight: "#e3f1ea", hexDark: "#13261f", swatchClass: "bg-tint" },
  { name: "navy", usage: "bg-navy", hexLight: "#101b2d", hexDark: "#0a0e14", swatchClass: "bg-navy" },
  { name: "navy-ink", usage: "text-navy-ink", hexLight: "#f3f4f6", hexDark: "#f3f4f6", swatchClass: "bg-navy-ink" },
  { name: "navy-muted", usage: "text-navy-muted", hexLight: "#a8b0be", hexDark: "#a8b0be", swatchClass: "bg-navy-muted" },
  { name: "danger", usage: "text-danger", hexLight: "#a93535", hexDark: "#e07777", swatchClass: "bg-danger" },
  { name: "danger-tint", usage: "bg-danger-tint", hexLight: "#faeaea", hexDark: "#2b1618", swatchClass: "bg-danger-tint" },
  { name: "warning", usage: "text-warning", hexLight: "#92530e", hexDark: "#d99a3a", swatchClass: "bg-warning" },
  { name: "warning-tint", usage: "bg-warning-tint", hexLight: "#fdf4e3", hexDark: "#281e10", swatchClass: "bg-warning-tint" },
] as const;

export default function StyleguidePage() {
  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="portal-container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size={28} withWordmark />
            <Badge variant="tint">Styleguide</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted sm:inline">Theme</span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="portal-container flex flex-col gap-12 py-10">
        {/* Overview */}
        <section className="flex flex-col gap-3">
          <h1>Design foundation</h1>
          <p className="max-w-2xl text-muted">
            Shared tokens, typography, and flat UI primitives for Portal.
            Use the theme toggle in the header to check light and dark modes at
            360px and 1280px widths.
          </p>
        </section>

        {/* Logo */}
        <section aria-labelledby="section-logo" className="flex flex-col gap-4">
          <h2 id="section-logo">Logo</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Icon mark sizes</CardTitle>
                <CardDescription>
                  Ring stroke uses ink so it adapts to light and dark surfaces.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-6 pt-1">
                <div className="flex items-center gap-2">
                  <Logo size={24} />
                  <span className="text-sm text-muted">24px</span>
                </div>
                <div className="flex items-center gap-2">
                  <Logo size={32} />
                  <span className="text-sm text-muted">32px</span>
                </div>
                <div className="flex items-center gap-2">
                  <Logo size={48} />
                  <span className="text-sm text-muted">48px</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>With wordmark</CardTitle>
                <CardDescription>
                  Portal set in Inter 700 with -0.02em tracking.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-6 pt-1">
                <Logo size={32} withWordmark />
                <div className="rounded-[12px] border border-line bg-bg px-3.5 py-2">
                  <Logo size={24} withWordmark />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Color Tokens */}
        <section aria-labelledby="section-colors" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="section-colors">Color tokens</h2>
            <p className="text-sm text-muted">
              CSS variables mapped into Tailwind utilities. Every surface is flat
              with 1px borders.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {COLOR_SWATCHES.map((token) => (
              <div
                key={token.name}
                className="flex flex-col gap-2.5 rounded-[16px] border border-line bg-surface p-3"
              >
                <div
                  className={`h-12 w-full rounded-[8px] border border-line ${token.swatchClass}`}
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-ink">
                    {token.name}
                  </span>
                  <span className="text-xs text-muted">{token.usage}</span>
                  <span className="text-xs text-muted">
                    {token.hexLight} / {token.hexDark}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Type Scale */}
        <section aria-labelledby="section-type" className="flex flex-col gap-4">
          <h2 id="section-type">Type scale</h2>
          <Card className="gap-6">
            <div className="flex flex-col gap-2 border-b border-line pb-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                Heading 1: clamp(38px, 8vw, 64px)
              </span>
              <p className="text-[clamp(38px,8vw,64px)] leading-[1.12] font-bold tracking-[-0.025em] text-ink">
                Clear work, paid in naira.
              </p>
            </div>
            <div className="flex flex-col gap-2 border-b border-line pb-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                Heading 2: clamp(26px, 4.2vw, 36px)
              </span>
              <p className="text-[clamp(26px,4.2vw,36px)] leading-[1.12] font-bold tracking-[-0.025em] text-ink">
                Four assistants, one calm workspace.
              </p>
            </div>
            <div className="flex flex-col gap-2 border-b border-line pb-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                Heading 3: 20px
              </span>
              <p className="text-[20px] leading-[1.12] font-bold tracking-[-0.025em] text-ink">
                Draft a client proposal in plain English
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                Body: 16px, line-height 1.55
              </span>
              <p className="max-w-2xl text-base leading-[1.55] text-ink">
                Portal keeps writing, business planning, images, and media in
                one place. You see the credit cost before anything runs, and
                failed tasks never cost credits.
              </p>
              <p className="max-w-2xl text-sm leading-[1.55] text-muted">
                Muted supporting text is reserved for hints, timestamps, and
                secondary details.
              </p>
            </div>
          </Card>
        </section>

        {/* Buttons & IconButton */}
        <section aria-labelledby="section-buttons" className="flex flex-col gap-4">
          <h2 id="section-buttons">Buttons and icon controls</h2>
          <Card className="gap-6">
            <div className="flex flex-col gap-3">
              <h3 className="text-base font-semibold">Medium (48px)</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" size="md">
                  Start writing
                  <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <Button variant="outline" size="md">
                  Compare plans
                </Button>
                <Button variant="ghost" size="md">
                  View history
                </Button>
                <Button variant="primary" size="md" loading>
                  Saving draft
                </Button>
                <Button variant="outline" size="md" disabled>
                  Unavailable
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-line pt-5">
              <h3 className="text-base font-semibold">Small (40px)</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" size="sm">
                  <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  New project
                </Button>
                <Button variant="outline" size="sm">
                  Export file
                </Button>
                <Button variant="ghost" size="sm">
                  Cancel
                </Button>
                <Button variant="ghost" size="sm" loading>
                  Loading
                </Button>
                <Button variant="primary" size="sm" disabled>
                  Disabled
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-line pt-5">
              <h3 className="text-base font-semibold">IconButton (40x40)</h3>
              <div className="flex flex-wrap items-center gap-3">
                <IconButton variant="ghost" aria-label="Search workspace">
                  <Search className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                </IconButton>
                <IconButton variant="outline" aria-label="Workspace settings">
                  <Settings className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                </IconButton>
                <IconButton variant="ghost" aria-label="Disabled action" disabled>
                  <CreditCard className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                </IconButton>
                <ThemeToggle />
              </div>
            </div>
          </Card>
        </section>

        {/* Badges */}
        <section aria-labelledby="section-badges" className="flex flex-col gap-4">
          <h2 id="section-badges">Badges</h2>
          <Card>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="green">Pro</Badge>
              <Badge variant="green">Popular</Badge>
              <Badge variant="tint">Naira billing</Badge>
              <Badge variant="tint">Saved brand</Badge>
              <Badge variant="neutral">Free tier</Badge>
              <Badge variant="warning">Low credits</Badge>
              <Badge variant="danger">Payment failed</Badge>
            </div>
          </Card>
        </section>

        {/* Cards and Status Notices */}
        <section aria-labelledby="section-cards" className="flex flex-col gap-4">
          <h2 id="section-cards">Cards</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Starter plan</CardTitle>
                <CardDescription>
                  Built for solo founders and small teams in Nigeria.
                </CardDescription>
                <CardAction>
                  <Badge variant="green">Popular</Badge>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <p className="text-2xl font-bold tracking-[-0.02em] text-ink">
                  NGN 2,500
                  <span className="text-sm font-normal text-muted"> / month</span>
                </p>
                <ul className="flex flex-col gap-1.5 text-sm text-muted">
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-green" strokeWidth={1.75} aria-hidden="true" />
                    <span>2,000 total credits with bonus</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-green" strokeWidth={1.75} aria-hidden="true" />
                    <span>PDF and Word file exports</span>
                  </li>
                </ul>
              </CardContent>
              <CardFooter>
                <Button variant="primary" size="md" className="w-full sm:w-auto">
                  Choose Starter
                </Button>
                <Button variant="outline" size="md" className="w-full sm:w-auto">
                  Details
                </Button>
              </CardFooter>
            </Card>

            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3 rounded-[16px] border border-warning/30 bg-warning-tint p-5 text-ink">
                <AlertTriangle
                  className="mt-0.5 size-5 shrink-0 text-warning"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-semibold text-warning">
                    Low credits remaining
                  </span>
                  <p className="text-sm text-ink">
                    You have 80 credits left. Upgrade your plan before starting a
                    longer media job.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-[16px] border border-danger/30 bg-danger-tint p-5 text-ink">
                <XCircle
                  className="mt-0.5 size-5 shrink-0 text-danger"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-semibold text-danger">
                    Card charge could not be completed
                  </span>
                  <p className="text-sm text-ink">
                    No credits were removed. Check your card limit or try bank
                    transfer.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Inputs and Textarea */}
        <section aria-labelledby="section-inputs" className="flex flex-col gap-4">
          <h2 id="section-inputs">Inputs and textarea</h2>
          <Card>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="sg-business" className="text-sm font-medium text-ink">
                  Business name
                </label>
                <Input
                  id="sg-business"
                  type="text"
                  placeholder="Kano Fresh Foods"
                  aria-describedby="sg-business-hint"
                />
                <p id="sg-business-hint" className="text-xs text-muted">
                  Used by assistants to match your tone and products.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="sg-email-error" className="text-sm font-medium text-ink">
                  Work email (error state)
                </label>
                <Input
                  id="sg-email-error"
                  type="email"
                  defaultValue="hello@kanofresh"
                  error
                  aria-describedby="sg-email-error-msg"
                />
                <p id="sg-email-error-msg" className="text-xs text-danger">
                  Enter a valid email address with a domain name.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="sg-disabled" className="text-sm font-medium text-ink">
                  Billing currency (disabled)
                </label>
                <Input
                  id="sg-disabled"
                  type="text"
                  defaultValue="Nigerian Naira (NGN)"
                  disabled
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="sg-brief" className="text-sm font-medium text-ink">
                  Project brief
                </label>
                <Textarea
                  id="sg-brief"
                  placeholder="Describe your target customers and goal."
                />
              </div>

              <div className="flex flex-col gap-2 md:col-span-2">
                <label htmlFor="sg-brief-error" className="text-sm font-medium text-ink">
                  Notes (error state)
                </label>
                <Textarea
                  id="sg-brief-error"
                  defaultValue="Too short"
                  error
                  aria-describedby="sg-brief-error-msg"
                />
                <p id="sg-brief-error-msg" className="text-xs text-danger">
                  Add at least one sentence so the assistant has enough context.
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* Skeletons */}
        <section aria-labelledby="section-skeletons" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="section-skeletons">Skeletons</h2>
            <p className="text-sm text-muted">
              Low-contrast shimmer that mirrors final card layouts and becomes
              static when reduced motion is enabled.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="justify-between">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <SkeletonText lines={3} />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <Skeleton className="h-10 w-24 rounded-[12px]" />
                <Skeleton className="h-10 w-24 rounded-[12px]" />
              </div>
            </Card>
            <SkeletonCard />
          </div>
        </section>
      </main>
    </div>
  );
}
