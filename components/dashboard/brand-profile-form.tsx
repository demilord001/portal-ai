"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/cn";
import {
  brandProfileSchema,
  DEFAULT_BRAND_TONE,
  TONE_OPTIONS,
  type BrandProfileInput,
  type BrandTone,
} from "@/lib/onboarding-schema";

type BrandFieldErrors = Partial<
  Record<"businessName" | "whatYouDo" | "audience" | "tone", string>
>;

export interface BrandProfileFormProps {
  initialProfile: BrandProfileInput | null;
  submitLabel?: string;
  onCancel?: () => void;
  onSaved: (profile: BrandProfileInput) => void;
}

export function BrandProfileForm({
  initialProfile,
  submitLabel = "Save details",
  onCancel,
  onSaved,
}: BrandProfileFormProps) {
  const [businessName, setBusinessName] = React.useState(
    initialProfile?.businessName ?? ""
  );
  const [whatYouDo, setWhatYouDo] = React.useState(
    initialProfile?.whatYouDo ?? ""
  );
  const [audience, setAudience] = React.useState(
    initialProfile?.audience ?? ""
  );
  const [tone, setTone] = React.useState<BrandTone>(
    initialProfile?.tone ?? DEFAULT_BRAND_TONE
  );
  const [fieldErrors, setFieldErrors] = React.useState<BrandFieldErrors>({});
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSaving) return;

    const parsed = brandProfileSchema.safeParse({
      businessName,
      whatYouDo,
      audience,
      tone,
    });

    if (!parsed.success) {
      const nextErrors: BrandFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (
          (key === "businessName" ||
            key === "whatYouDo" ||
            key === "audience" ||
            key === "tone") &&
          !nextErrors[key]
        ) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSaveError(null);
    setIsSaving(true);

    try {
      const response = await fetch("/api/brand-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
        brandProfile?: BrandProfileInput;
      } | null;

      if (!response.ok) {
        setSaveError(
          data?.error ||
            "We could not save your brand profile right now. Please try again."
        );
        setIsSaving(false);
        return;
      }

      setIsSaving(false);
      onSaved(data?.brandProfile ?? parsed.data);
    } catch {
      setSaveError(
        "Could not reach Portal. Check your connection and try again."
      );
      setIsSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      {saveError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-danger/30 bg-danger-tint px-3.5 py-3 text-sm text-danger"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{saveError}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="dashboard-brand-business-name">
          Business or personal name
        </Label>
        <Input
          id="dashboard-brand-business-name"
          name="businessName"
          type="text"
          autoComplete="organization"
          placeholder="Kano Fresh Foods or Adaobi Okafor"
          value={businessName}
          error={Boolean(fieldErrors.businessName)}
          aria-describedby={
            fieldErrors.businessName
              ? "dashboard-brand-business-name-error"
              : undefined
          }
          onChange={(e) => {
            setBusinessName(e.target.value);
            if (fieldErrors.businessName) {
              setFieldErrors((prev) => ({ ...prev, businessName: undefined }));
            }
          }}
        />
        {fieldErrors.businessName ? (
          <p
            id="dashboard-brand-business-name-error"
            className="text-xs font-medium text-danger"
          >
            {fieldErrors.businessName}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="dashboard-brand-what-you-do">What you do</Label>
        <Input
          id="dashboard-brand-what-you-do"
          name="whatYouDo"
          type="text"
          placeholder="We deliver fresh packaged produce across Lagos."
          value={whatYouDo}
          error={Boolean(fieldErrors.whatYouDo)}
          aria-describedby={
            fieldErrors.whatYouDo
              ? "dashboard-brand-what-you-do-error"
              : undefined
          }
          onChange={(e) => {
            setWhatYouDo(e.target.value);
            if (fieldErrors.whatYouDo) {
              setFieldErrors((prev) => ({ ...prev, whatYouDo: undefined }));
            }
          }}
        />
        {fieldErrors.whatYouDo ? (
          <p
            id="dashboard-brand-what-you-do-error"
            className="text-xs font-medium text-danger"
          >
            {fieldErrors.whatYouDo}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="dashboard-brand-audience">Who your audience is</Label>
        <Input
          id="dashboard-brand-audience"
          name="audience"
          type="text"
          placeholder="Busy families and small restaurants"
          value={audience}
          error={Boolean(fieldErrors.audience)}
          aria-describedby={
            fieldErrors.audience ? "dashboard-brand-audience-error" : undefined
          }
          onChange={(e) => {
            setAudience(e.target.value);
            if (fieldErrors.audience) {
              setFieldErrors((prev) => ({ ...prev, audience: undefined }));
            }
          }}
        />
        {fieldErrors.audience ? (
          <p
            id="dashboard-brand-audience-error"
            className="text-xs font-medium text-danger"
          >
            {fieldErrors.audience}
          </p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="text-sm font-medium text-ink">Tone</legend>
        <RadioGroup
          value={tone}
          onValueChange={(value) => {
            setTone(value as BrandTone);
            if (fieldErrors.tone) {
              setFieldErrors((prev) => ({ ...prev, tone: undefined }));
            }
          }}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        >
          {TONE_OPTIONS.map((option) => {
            const isChecked = tone === option.value;
            return (
              <label
                key={option.value}
                htmlFor={`dashboard-tone-${option.value}`}
                className={cn(
                  "portal-press flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-3.5 py-2 text-sm font-medium transition-colors",
                  isChecked
                    ? "border-green bg-tint text-ink"
                    : "border-line bg-surface text-ink hover:bg-bg"
                )}
              >
                <span>{option.label}</span>
                <RadioGroupItem
                  id={`dashboard-tone-${option.value}`}
                  value={option.value}
                />
              </label>
            );
          })}
        </RadioGroup>
        {fieldErrors.tone ? (
          <p className="text-xs font-medium text-danger">{fieldErrors.tone}</p>
        ) : null}
      </fieldset>

      <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-end">
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isSaving}
            onClick={onCancel}
            className="portal-press w-full sm:w-auto"
          >
            Cancel
          </Button>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          size="md"
          loading={isSaving}
          className="portal-press w-full sm:w-auto"
        >
          {isSaving ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
