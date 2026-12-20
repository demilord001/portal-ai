"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Briefcase,
  Check,
  Image as ImageIcon,
  PenLine,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import {
  brandProfileSchema,
  DEFAULT_BRAND_TONE,
  selectedAssistantsSchema,
  TONE_OPTIONS,
  type AssistantId,
  type BrandTone,
  type OnboardingPayload,
} from "@/lib/onboarding-schema";

interface AssistantCardDef {
  id: AssistantId;
  name: string;
  category: string;
  promise: string;
  description: string;
  planBadge: string;
  extraNote?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const ASSISTANTS: readonly AssistantCardDef[] = [
  {
    id: "quill",
    name: "Quill",
    category: "writing",
    promise: "Writes it right the first time.",
    description:
      "Emails, blog posts, captions, scripts, customer replies, summaries, and translation, including Yoruba, Igbo and Hausa.",
    planBadge: "Free",
    icon: PenLine,
  },
  {
    id: "ledger",
    name: "Ledger",
    category: "business",
    promise: "Turns ideas into business-ready work.",
    description:
      "Business plans, pitch decks, marketing strategy, resumes, ad copy.",
    planBadge: "Free",
    icon: Briefcase,
  },
  {
    id: "lumen",
    name: "Lumen",
    category: "images",
    promise: "Pictures that look professionally made.",
    description: "Images, logos, photo edits.",
    planBadge: "Free",
    icon: ImageIcon,
  },
  {
    id: "echo",
    name: "Echo",
    category: "audio and video",
    promise: "Gives your words a voice.",
    description:
      "Voiceovers, music, video clips, audio and video translation.",
    planBadge: "Free taste",
    extraNote: "Free taste, full access with Pro",
    icon: AudioLines,
  },
] as const;

type StepNumber = 1 | 2 | 3;

type BrandFieldErrors = Partial<
  Record<"businessName" | "whatYouDo" | "audience" | "tone", string>
>;

export interface OnboardingFlowProps {
  firstName: string | null;
}

export function OnboardingFlow({ firstName }: OnboardingFlowProps) {
  const router = useRouter();
  const stepHeadingRef = React.useRef<HTMLHeadingElement>(null);

  const [step, setStep] = React.useState<StepNumber>(1);
  const [selectedAssistants, setSelectedAssistants] = React.useState<
    AssistantId[]
  >([]);
  const [step1Error, setStep1Error] = React.useState<string | null>(null);

  const [businessName, setBusinessName] = React.useState("");
  const [whatYouDo, setWhatYouDo] = React.useState("");
  const [audience, setAudience] = React.useState("");
  const [tone, setTone] = React.useState<BrandTone>(DEFAULT_BRAND_TONE);
  const [brandErrors, setBrandErrors] = React.useState<BrandFieldErrors>({});
  const [brandSkipped, setBrandSkipped] = React.useState(false);

  const [isSaving, setIsSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const moveToStep = (nextStep: StepNumber) => {
    setStep(nextStep);
    requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  };

  const toggleAssistant = (id: AssistantId) => {
    setStep1Error(null);
    setSelectedAssistants((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStep1Continue = () => {
    const parsed = selectedAssistantsSchema.safeParse(selectedAssistants);
    if (!parsed.success) {
      setStep1Error(
        parsed.error.issues[0]?.message ||
          "Pick at least one assistant to continue."
      );
      return;
    }
    setStep1Error(null);
    moveToStep(2);
  };

  const handleStep2Continue = (event: React.FormEvent) => {
    event.preventDefault();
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
      setBrandErrors(nextErrors);
      return;
    }

    setBrandErrors({});
    setBrandSkipped(false);
    setSaveError(null);
    moveToStep(3);
  };

  const handleSkipBrand = () => {
    setBrandErrors({});
    setBrandSkipped(true);
    setSaveError(null);
    moveToStep(3);
  };

  const handleComplete = async () => {
    if (isSaving) return;
    setSaveError(null);
    setIsSaving(true);

    const payload: OnboardingPayload = brandSkipped
      ? {
          selectedAssistants,
          skipBrandProfile: true,
        }
      : {
          selectedAssistants,
          skipBrandProfile: false,
          brandProfile: {
            businessName: businessName.trim(),
            whatYouDo: whatYouDo.trim(),
            audience: audience.trim(),
            tone,
          },
        };

    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setSaveError(
          data?.error ||
            "We could not save your setup right now. Please try again."
        );
        setIsSaving(false);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setSaveError(
        "Could not reach Portal. Check your connection and try again."
      );
      setIsSaving(false);
    }
  };

  const welcomeText = firstName
    ? `Welcome, ${firstName}. Pick the assistants you want to start with.`
    : "Welcome to Portal. Pick the assistants you want to start with.";

  const selectedNames = ASSISTANTS.filter((item) =>
    selectedAssistants.includes(item.id)
  ).map((item) => item.name);

  const selectedToneLabel =
    TONE_OPTIONS.find((item) => item.value === tone)?.label ?? "Plain English";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* Progress bar */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium text-ink">Step {step} of 3</span>
          <span className="text-muted">
            {step === 1
              ? "Meet your assistants"
              : step === 2
                ? "Brand profile"
                : "All set"}
          </span>
        </div>

        <div
          className="grid grid-cols-3 gap-2"
          role="progressbar"
          aria-label="Onboarding progress"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={3}
        >
          {[1, 2, 3].map((stepIndex) => (
            <span
              key={stepIndex}
              className={cn(
                "h-1.5 w-full rounded-full transition-colors duration-200",
                stepIndex <= step ? "bg-green" : "bg-line"
              )}
            />
          ))}
        </div>
      </div>

      {/* STEP 1 */}
      {step === 1 ? (
        <section
          key="step-1"
          aria-labelledby="onboarding-step1-heading"
          className="portal-step-enter flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <h1
              id="onboarding-step1-heading"
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink outline-none sm:text-[34px]"
            >
              Meet your assistants
            </h1>
            <p className="text-base leading-[1.55] text-muted">{welcomeText}</p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-base font-semibold text-ink">
                What do you want to use Portal for?
              </p>
              <span className="text-xs text-muted">
                {selectedAssistants.length === 0
                  ? "Select one or more"
                  : `${selectedAssistants.length} selected`}
              </span>
            </div>

            {step1Error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[12px] border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger"
              >
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{step1Error}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ASSISTANTS.map((assistant) => {
                const Icon = assistant.icon;
                const isSelected = selectedAssistants.includes(assistant.id);

                return (
                  <button
                    key={assistant.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleAssistant(assistant.id)}
                    className={cn(
                      "portal-card-lift portal-press flex h-full w-full cursor-pointer flex-col justify-between gap-4 rounded-[16px] border p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
                      isSelected
                        ? "border-green bg-tint"
                        : "border-line bg-surface hover:border-muted/50"
                    )}
                  >
                    <div className="flex w-full flex-col gap-3.5">
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-[12px]",
                              isSelected
                                ? "bg-surface text-green"
                                : "bg-tint text-green"
                            )}
                            aria-hidden="true"
                          >
                            <Icon className="size-5" strokeWidth={1.75} />
                          </span>
                          <div className="flex flex-col">
                            <span className="text-lg leading-tight font-bold text-ink">
                              {assistant.name}
                            </span>
                            <span className="text-xs text-muted">
                              {assistant.category}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge variant={isSelected ? "green" : "tint"}>
                            {assistant.planBadge}
                          </Badge>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex size-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors",
                              isSelected
                                ? "border-green bg-green text-green-ink"
                                : "border-line bg-bg text-transparent"
                            )}
                          >
                            <Check className="size-3.5" strokeWidth={2.25} />
                          </span>
                        </div>
                      </div>

                      <p className="text-sm font-semibold text-ink">
                        {assistant.promise}
                      </p>

                      <p className="text-sm leading-[1.55] text-muted">
                        {assistant.description}
                      </p>
                    </div>

                    {assistant.extraNote ? (
                      <div className="w-full border-t border-line pt-3">
                        <Badge variant="neutral" className="font-medium">
                          {assistant.extraNote}
                        </Badge>
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              You can switch assistants any time inside Portal.
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleStep1Continue}
              className="portal-press w-full sm:w-auto"
            >
              Continue
              <ArrowRight
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Button>
          </div>
        </section>
      ) : null}

      {/* STEP 2 */}
      {step === 2 ? (
        <section
          key="step-2"
          aria-labelledby="onboarding-step2-heading"
          className="portal-step-enter flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <h1
              id="onboarding-step2-heading"
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink outline-none sm:text-[34px]"
            >
              Your brand profile
            </h1>
            <p className="text-base leading-[1.55] text-muted">
              Your assistants use this so everything sounds like you.
            </p>
          </div>

          <Card>
            <form
              noValidate
              onSubmit={handleStep2Continue}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor="brand-business-name">
                  Business or personal name
                </Label>
                <Input
                  id="brand-business-name"
                  name="businessName"
                  type="text"
                  autoComplete="organization"
                  placeholder="Kano Fresh Foods or Adaobi Okafor"
                  value={businessName}
                  error={Boolean(brandErrors.businessName)}
                  aria-describedby={
                    brandErrors.businessName
                      ? "brand-business-name-error"
                      : undefined
                  }
                  onChange={(e) => {
                    setBusinessName(e.target.value);
                    if (brandErrors.businessName) {
                      setBrandErrors((prev) => ({
                        ...prev,
                        businessName: undefined,
                      }));
                    }
                  }}
                />
                {brandErrors.businessName ? (
                  <p
                    id="brand-business-name-error"
                    className="text-xs font-medium text-danger"
                  >
                    {brandErrors.businessName}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="brand-what-you-do">What you do</Label>
                <Input
                  id="brand-what-you-do"
                  name="whatYouDo"
                  type="text"
                  placeholder="We deliver fresh packaged produce across Lagos."
                  value={whatYouDo}
                  error={Boolean(brandErrors.whatYouDo)}
                  aria-describedby={
                    brandErrors.whatYouDo
                      ? "brand-what-you-do-error"
                      : undefined
                  }
                  onChange={(e) => {
                    setWhatYouDo(e.target.value);
                    if (brandErrors.whatYouDo) {
                      setBrandErrors((prev) => ({
                        ...prev,
                        whatYouDo: undefined,
                      }));
                    }
                  }}
                />
                {brandErrors.whatYouDo ? (
                  <p
                    id="brand-what-you-do-error"
                    className="text-xs font-medium text-danger"
                  >
                    {brandErrors.whatYouDo}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="brand-audience">Who your audience is</Label>
                <Input
                  id="brand-audience"
                  name="audience"
                  type="text"
                  placeholder="Busy families and small restaurants"
                  value={audience}
                  error={Boolean(brandErrors.audience)}
                  aria-describedby={
                    brandErrors.audience ? "brand-audience-error" : undefined
                  }
                  onChange={(e) => {
                    setAudience(e.target.value);
                    if (brandErrors.audience) {
                      setBrandErrors((prev) => ({
                        ...prev,
                        audience: undefined,
                      }));
                    }
                  }}
                />
                {brandErrors.audience ? (
                  <p
                    id="brand-audience-error"
                    className="text-xs font-medium text-danger"
                  >
                    {brandErrors.audience}
                  </p>
                ) : null}
              </div>

              <fieldset className="flex flex-col gap-2.5">
                <legend className="text-sm font-medium text-ink">Tone</legend>
                <RadioGroup
                  value={tone}
                  onValueChange={(value) => {
                    setTone(value as BrandTone);
                    if (brandErrors.tone) {
                      setBrandErrors((prev) => ({ ...prev, tone: undefined }));
                    }
                  }}
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {TONE_OPTIONS.map((option) => {
                    const isChecked = tone === option.value;
                    return (
                      <label
                        key={option.value}
                        htmlFor={`tone-${option.value}`}
                        className={cn(
                          "portal-press flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-4 py-2.5 text-sm font-medium transition-colors",
                          isChecked
                            ? "border-green bg-tint text-ink"
                            : "border-line bg-surface text-ink hover:bg-bg"
                        )}
                      >
                        <span>{option.label}</span>
                        <RadioGroupItem
                          id={`tone-${option.value}`}
                          value={option.value}
                        />
                      </label>
                    );
                  })}
                </RadioGroup>
                {brandErrors.tone ? (
                  <p className="text-xs font-medium text-danger">
                    {brandErrors.tone}
                  </p>
                ) : null}
              </fieldset>

              <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => moveToStep(1)}
                    className="portal-press w-full sm:w-auto"
                  >
                    <ArrowLeft
                      className="size-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    Back
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    onClick={handleSkipBrand}
                    className="portal-press w-full sm:w-auto"
                  >
                    Skip for now
                  </Button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="portal-press w-full sm:w-auto"
                >
                  Continue
                  <ArrowRight
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </form>
          </Card>
        </section>
      ) : null}

      {/* STEP 3 */}
      {step === 3 ? (
        <section
          key="step-3"
          aria-labelledby="onboarding-step3-heading"
          className="portal-step-enter flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <h1
              id="onboarding-step3-heading"
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-ink outline-none sm:text-[34px]"
            >
              All set
            </h1>
            <p className="text-base leading-[1.55] text-muted">
              Your free plan is ready. Your assistants are waiting in your
              workspace.
            </p>
          </div>

          {saveError ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-[16px] border border-danger/30 bg-danger-tint p-5 text-danger sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5 text-sm">
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{saveError}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleComplete}
                className="portal-press shrink-0 border-danger/40 text-danger hover:bg-surface"
              >
                Try again
              </Button>
            </div>
          ) : null}

          <Card className="gap-5">
            {isSaving ? (
              <div
                className="flex flex-col gap-4"
                aria-busy="true"
                aria-label="Saving your setup"
              >
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <SkeletonText lines={3} />
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex size-8 items-center justify-center rounded-full bg-tint text-green"
                      aria-hidden="true"
                    >
                      <Check className="size-4" strokeWidth={2} />
                    </span>
                    <span className="text-base font-semibold text-ink">
                      Free plan ready
                    </span>
                  </div>
                  <Badge variant="tint">Ready</Badge>
                </div>

                <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs font-medium text-muted">
                      Selected assistants
                    </dt>
                    <dd className="font-medium text-ink">
                      {selectedNames.join(", ")}
                    </dd>
                  </div>

                  <div className="flex flex-col gap-1">
                    <dt className="text-xs font-medium text-muted">
                      Brand profile
                    </dt>
                    <dd className="font-medium text-ink">
                      {brandSkipped
                        ? "Skipped for now (you can add this later)"
                        : `${businessName.trim()} (${selectedToneLabel})`}
                    </dd>
                  </div>
                </dl>
              </>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={isSaving}
                onClick={() => moveToStep(2)}
                className="portal-press w-full sm:w-auto"
              >
                <ArrowLeft
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Back
              </Button>

              <Button
                type="button"
                variant="primary"
                size="md"
                loading={isSaving}
                onClick={handleComplete}
                className="portal-press w-full sm:w-auto"
              >
                {isSaving ? "Saving setup..." : "Go to my dashboard"}
                {!isSaving ? (
                  <ArrowRight
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                ) : null}
              </Button>
            </div>
          </Card>
        </section>
      ) : null}
    </div>
  );
}
