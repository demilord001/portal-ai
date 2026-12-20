"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BookmarkCheck, Pencil, Plus } from "lucide-react";
import { BrandProfileForm } from "@/components/dashboard/brand-profile-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { TONE_OPTIONS, type BrandProfileInput } from "@/lib/onboarding-schema";

export interface BrandProfileCardProps {
  initialProfile: BrandProfileInput | null;
}

export function BrandProfileCard({ initialProfile }: BrandProfileCardProps) {
  const router = useRouter();
  const [optimisticProfile, setOptimisticProfile] = React.useState<{
    forInitial: BrandProfileInput | null;
    value: BrandProfileInput;
  } | null>(null);
  const [open, setOpen] = React.useState(false);

  const profile =
    optimisticProfile && optimisticProfile.forInitial === initialProfile
      ? optimisticProfile.value
      : initialProfile;

  const toneLabel = profile
    ? (TONE_OPTIONS.find((item) => item.value === profile.tone)?.label ??
      profile.tone)
    : null;

  const handleSaved = (nextProfile: BrandProfileInput) => {
    setOptimisticProfile({ forInitial: initialProfile, value: nextProfile });
    setOpen(false);
    router.refresh();
  };

  return (
    <>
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
              <CardTitle className="text-lg">Your brand profile</CardTitle>
              <CardDescription>
                Shared with every assistant so results sound like you.
              </CardDescription>
            </div>
          </div>

          <CardAction>
            <Button
              type="button"
              variant={profile ? "outline" : "primary"}
              size="sm"
              onClick={() => setOpen(true)}
              className="portal-press"
            >
              {profile ? (
                <>
                  <Pencil
                    className="size-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Edit</span>
                </>
              ) : (
                <>
                  <Plus
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Add details</span>
                </>
              )}
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent>
          {profile ? (
            <dl className="grid grid-cols-1 gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted">
                  Business or name
                </dt>
                <dd className="font-semibold text-ink">
                  {profile.businessName}
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted">Tone</dt>
                <dd>
                  <Badge variant="tint">{toneLabel}</Badge>
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted">What you do</dt>
                <dd className="text-ink">{profile.whatYouDo}</dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted">Audience</dt>
                <dd className="text-ink">{profile.audience}</dd>
              </div>
            </dl>
          ) : (
            <div className="rounded-[12px] border border-line bg-bg px-4 py-3.5 text-sm text-muted">
              Add your business details so every assistant can use them.
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[16px] border border-line bg-surface p-5 text-ink ring-0 sm:max-w-lg sm:p-6">
          <DialogHeader className="pr-8">
            <DialogTitle className="text-xl font-bold tracking-[-0.02em] text-ink">
              {profile ? "Edit brand profile" : "Add brand profile"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted">
              Your assistants use this so everything sounds like you.
            </DialogDescription>
          </DialogHeader>

          <BrandProfileForm
            key={open ? "open" : "closed"}
            initialProfile={profile}
            submitLabel={profile ? "Save changes" : "Save details"}
            onCancel={() => setOpen(false)}
            onSaved={handleSaved}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
