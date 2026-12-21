"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  LogOut,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  Sun,
  Trash2,
  User,
} from "lucide-react";
import { useTheme } from "next-themes";
import { usePortalClerkAppearance } from "@/components/auth/use-portal-clerk-appearance";
import { BrandProfileForm } from "@/components/dashboard/brand-profile-form";
import { useCredits } from "@/components/dashboard/credits-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import type { BrandProfileInput } from "@/lib/onboarding-schema";

export interface AccountViewProps {
  name: string | null;
  email: string | null;
  initialBrandProfile: BrandProfileInput | null;
  clerkConfigured: boolean;
}

const emptySubscribe = () => () => {};

const THEME_CHOICES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

function formatPeriodEnd(isoDate: string | null): string {
  if (!isoDate) {
    return "No expiry (Free plan)";
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "Monthly cycle";
  }
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeZone: "Africa/Lagos",
  }).format(date);
}

export function AccountView({
  name,
  email,
  initialBrandProfile,
  clerkConfigured,
}: AccountViewProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const { summary, loading: creditsLoading, error: creditsError, retry } =
    useCredits();

  // Brand profile state
  const [brandProfile, setBrandProfile] =
    React.useState<BrandProfileInput | null>(initialBrandProfile);
  const [brandSavedMessage, setBrandSavedMessage] = React.useState<
    string | null
  >(null);

  // Data export state
  const [isExporting, setIsExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = React.useState<string | null>(null);

  // Delete account dialog state
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState("");
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [clerkDeleteFailed, setClerkDeleteFailed] = React.useState(false);

  // Sign out state
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const handleDownloadData = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError(null);
    setExportSuccess(null);

    try {
      const response = await fetch("/api/account/export", {
        method: "GET",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setExportError(
          data?.error ||
            "We could not prepare your data download right now. Please try again."
        );
        setIsExporting(false);
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const dateStamp = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `portal-data-${dateStamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      setExportSuccess("Your data download has started.");
    } catch {
      setExportError(
        "Could not reach Portal. Check your connection and try again."
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink sm:text-[34px]">
          Account
        </h1>
        <p className="text-base leading-[1.55] text-muted">
          Manage your profile, brand details, plan and data settings.
        </p>
      </header>

      {/* 1. Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
              aria-hidden="true"
            >
              <User className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-lg">Profile</CardTitle>
              <CardDescription>
                Your name and email come from your sign-in account.
              </CardDescription>
            </div>
          </div>

          {clerkConfigured ? (
            <CardAction>
              <ClerkProfileButton />
            </CardAction>
          ) : null}
        </CardHeader>

        <CardContent>
          <dl className="grid grid-cols-1 gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-muted">Name</dt>
              <dd className="font-semibold text-ink">
                {name || "Not provided"}
              </dd>
            </div>

            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-muted">Email</dt>
              <dd className="break-all font-semibold text-ink">
                {email || "Not provided"}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted">
            You can also update your name, email or password from your avatar
            menu.
          </p>
        </CardContent>
      </Card>

      {/* 2. Brand profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
              aria-hidden="true"
            >
              <BookmarkCheck className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-lg">Brand profile</CardTitle>
              <CardDescription>
                Shared with every assistant so results sound like you.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 border-t border-line pt-4">
          {!brandProfile ? (
            <div className="rounded-[12px] border border-line bg-bg px-4 py-3 text-sm text-muted">
              No brand profile saved yet. Fill in your details below so every
              assistant can use them.
            </div>
          ) : null}

          {brandSavedMessage ? (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-[12px] border border-green/30 bg-tint px-3.5 py-2.5 text-sm font-medium text-ink"
            >
              <CheckCircle2
                className="size-4 shrink-0 text-green"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{brandSavedMessage}</span>
            </div>
          ) : null}

          <BrandProfileForm
            initialProfile={brandProfile}
            submitLabel={brandProfile ? "Save changes" : "Save details"}
            onSaved={(nextProfile) => {
              setBrandProfile(nextProfile);
              setBrandSavedMessage("Brand profile saved.");
              router.refresh();
            }}
          />
        </CardContent>
      </Card>

      {/* 3. Plan and credits */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
              aria-hidden="true"
            >
              <CreditCard className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-lg">Plan and credits</CardTitle>
              <CardDescription>
                Your current plan, credit balance and billing period.
              </CardDescription>
            </div>
          </div>

          <CardAction>
            <Link
              href="/app/upgrade"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "portal-press"
              )}
            >
              View plans
            </Link>
          </CardAction>
        </CardHeader>

        <CardContent className="border-t border-line pt-4">
          {creditsLoading ? (
            <div
              className="grid grid-cols-1 gap-4 sm:grid-cols-3"
              aria-busy="true"
              aria-label="Loading plan and credits"
            >
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
          ) : creditsError || !summary ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-[12px] border border-danger/30 bg-danger-tint p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0 text-danger"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p className="text-sm text-ink">
                  {creditsError ||
                    "We could not load your plan and credits right now."}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={retry}
                className="portal-press shrink-0 bg-surface"
              >
                <RefreshCw
                  className="size-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Retry</span>
              </Button>
            </div>
          ) : (
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted">Current plan</dt>
                <dd className="flex items-center gap-2">
                  <span className="font-semibold text-ink">
                    {summary.planName}
                  </span>
                  <Badge variant="tint">{summary.priceLabel}</Badge>
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted">
                  Credit balance
                </dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {summary.balance.toLocaleString()} /{" "}
                  {summary.monthlyTotalCredits.toLocaleString()} credits
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted">Period end</dt>
                <dd className="font-semibold text-ink">
                  {formatPeriodEnd(summary.grant.periodEnd)}
                </dd>
              </div>
            </dl>
          )}
        </CardContent>
      </Card>

      {/* 4. Appearance */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
              aria-hidden="true"
            >
              <Palette className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-lg">Appearance</CardTitle>
              <CardDescription>
                Choose how Portal looks on this device.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="border-t border-line pt-4">
          <div
            role="group"
            aria-label="Theme preference"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {THEME_CHOICES.map((choice) => {
              const Icon = choice.icon;
              const isSelected = mounted && (theme ?? "system") === choice.value;

              return (
                <button
                  key={choice.value}
                  type="button"
                  aria-pressed={mounted ? isSelected : undefined}
                  onClick={() => setTheme(choice.value)}
                  className={cn(
                    "portal-press flex min-h-11 items-center justify-center gap-2 rounded-[12px] border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
                    isSelected
                      ? "border-green bg-tint text-ink"
                      : "border-line bg-surface text-muted hover:bg-bg hover:text-ink"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      isSelected ? "text-green" : "text-muted"
                    )}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{choice.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 5. Data and privacy */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-tint text-green"
              aria-hidden="true"
            >
              <Shield className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-lg">Data and privacy</CardTitle>
              <CardDescription>
                Download a copy of your Portal data or permanently delete your
                account.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 border-t border-line pt-4">
          {exportError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[12px] border border-danger/30 bg-danger-tint px-3.5 py-3 text-sm text-danger"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{exportError}</span>
            </div>
          ) : null}

          {exportSuccess ? (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-[12px] border border-green/30 bg-tint px-3.5 py-2.5 text-sm font-medium text-ink"
            >
              <CheckCircle2
                className="size-4 shrink-0 text-green"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{exportSuccess}</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              type="button"
              variant="outline"
              size="md"
              loading={isExporting}
              onClick={handleDownloadData}
              className="portal-press w-full sm:w-auto"
            >
              <Download
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>
                {isExporting ? "Preparing download..." : "Download my data"}
              </span>
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="md"
              onClick={() => {
                setDeleteConfirmText("");
                setDeleteError(null);
                setClerkDeleteFailed(false);
                setDeleteOpen(true);
              }}
              className="portal-press w-full sm:w-auto"
            >
              <Trash2
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Delete my account</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 6. Sign out */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-bg text-muted"
              aria-hidden="true"
            >
              <LogOut className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-lg">Sign out</CardTitle>
              <CardDescription>
                Sign out of Portal on this browser.
              </CardDescription>
            </div>
          </div>

          <CardAction>
            {clerkConfigured ? (
              <ClerkSignOutButton
                isSigningOut={isSigningOut}
                setIsSigningOut={setIsSigningOut}
              />
            ) : (
              <Button type="button" variant="outline" size="md" disabled>
                Sign out
              </Button>
            )}
          </CardAction>
        </CardHeader>
      </Card>

      {/* Delete account confirmation dialog */}
      <DeleteAccountDialog
        open={deleteOpen}
        onOpenChange={(nextOpen) => {
          if (!isDeleting) {
            setDeleteOpen(nextOpen);
          }
        }}
        confirmText={deleteConfirmText}
        setConfirmText={setDeleteConfirmText}
        isDeleting={isDeleting}
        setIsDeleting={setIsDeleting}
        deleteError={deleteError}
        setDeleteError={setDeleteError}
        clerkDeleteFailed={clerkDeleteFailed}
        setClerkDeleteFailed={setClerkDeleteFailed}
        clerkConfigured={clerkConfigured}
      />
    </div>
  );
}

function ClerkProfileButton() {
  const { openUserProfile } = useClerk();
  const appearance = usePortalClerkAppearance();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => openUserProfile({ appearance })}
      className="portal-press"
    >
      <span>Manage profile</span>
      <ExternalLink className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
    </Button>
  );
}

function ClerkSignOutButton({
  isSigningOut,
  setIsSigningOut,
}: {
  isSigningOut: boolean;
  setIsSigningOut: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const { signOut } = useClerk();

  return (
    <Button
      type="button"
      variant="outline"
      size="md"
      loading={isSigningOut}
      onClick={async () => {
        if (isSigningOut) return;
        setIsSigningOut(true);
        await signOut({ redirectUrl: "/" });
      }}
      className="portal-press"
    >
      <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
      <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
}

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confirmText: string;
  setConfirmText: (value: string) => void;
  isDeleting: boolean;
  setIsDeleting: (value: boolean) => void;
  deleteError: string | null;
  setDeleteError: (value: string | null) => void;
  clerkDeleteFailed: boolean;
  setClerkDeleteFailed: (value: boolean) => void;
  clerkConfigured: boolean;
}

function ClerkSignOutBinder({
  signOutRef,
}: {
  signOutRef: React.MutableRefObject<
    ((options?: { redirectUrl?: string }) => Promise<void>) | null
  >;
}) {
  const { signOut } = useClerk();
  React.useEffect(() => {
    signOutRef.current = signOut;
    return () => {
      signOutRef.current = null;
    };
  }, [signOut, signOutRef]);
  return null;
}

function DeleteAccountDialog({
  open,
  onOpenChange,
  confirmText,
  setConfirmText,
  isDeleting,
  setIsDeleting,
  deleteError,
  setDeleteError,
  clerkDeleteFailed,
  setClerkDeleteFailed,
  clerkConfigured,
}: DeleteAccountDialogProps) {
  const router = useRouter();
  const signOutRef = React.useRef<
    ((options?: { redirectUrl?: string }) => Promise<void>) | null
  >(null);
  const isConfirmed = confirmText.trim() === "DELETE";

  const handleDelete = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isConfirmed || isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE" }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        clerkDeleteFailed?: boolean;
      } | null;

      if (!response.ok || !data?.ok) {
        setClerkDeleteFailed(Boolean(data?.clerkDeleteFailed));
        setDeleteError(
          data?.error ||
            "We could not delete your account right now. Please try again."
        );
        setIsDeleting(false);
        return;
      }

      if (clerkConfigured && signOutRef.current) {
        await signOutRef.current({ redirectUrl: "/?deleted=1" });
      } else {
        router.push("/?deleted=1");
      }
    } catch {
      setDeleteError(
        "Could not reach Portal. Check your connection and try again."
      );
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {clerkConfigured ? <ClerkSignOutBinder signOutRef={signOutRef} /> : null}
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[16px] border border-line bg-surface p-5 text-ink ring-0 sm:max-w-lg sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl font-bold tracking-[-0.02em] text-ink">
            Delete your Portal account
          </DialogTitle>
          <DialogDescription className="text-sm leading-[1.55] text-muted">
            This permanently deletes your account and cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleDelete} className="flex flex-col gap-4">
          <div className="rounded-[12px] border border-line bg-bg p-4 text-sm text-ink">
            <p className="font-semibold">What will be removed:</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">
              <li>Your Portal sign-in account</li>
              <li>Your saved brand profile</li>
              <li>Your current plan status and remaining credit balance</li>
              <li>Your credit ledger and payment history records</li>
            </ul>
          </div>

          {deleteError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[12px] border border-danger/30 bg-danger-tint px-3.5 py-3 text-sm text-danger"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{deleteError}</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="delete-account-confirm">
              Type <span className="font-bold">DELETE</span> to confirm
            </Label>
            <Input
              id="delete-account-confirm"
              type="text"
              autoComplete="off"
              placeholder="DELETE"
              value={confirmText}
              disabled={isDeleting}
              onChange={(event) => setConfirmText(event.target.value)}
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isDeleting}
              onClick={() => onOpenChange(false)}
              className="portal-press w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="md"
              disabled={!isConfirmed || isDeleting}
              loading={isDeleting}
              className="portal-press w-full sm:w-auto"
            >
              {isDeleting
                ? "Deleting..."
                : clerkDeleteFailed
                  ? "Retry delete"
                  : "Delete my account"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
