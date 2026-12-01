"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  motionTokens,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";
import { AnimatedProgressBar, AutoHeight } from "@/components/animate-ui";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Save,
  Send,
} from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";
import {
  saveMembershipDraftAction,
  submitMembershipApplicationAction,
  type ApplicationPayload,
} from "@/app/join/actions";
import { isValidUsernameFormat, normalizeUsername } from "@/lib/format";
import { INTEREST_OPTIONS } from "@/lib/profile-options";
import {
  academicLevelSchema,
  genderSchema,
  optionalEmailSchema,
  optionalPhoneSchema,
  optionalSocialLinkSchema,
  phoneFieldSchema,
} from "@/lib/validators";
import {
  REGISTRATION_STEPS,
  RegistrationSteps,
  type SkillOption,
} from "./RegistrationSteps";
import type { EstateStreetOption } from "@/lib/streets";

export type { SkillOption };

export interface JoinWizardProps {
  userId: string;
  initialAvatarUrl?: string | null;
  initialData: ApplicationPayload;
  skills: SkillOption[];
  streets: EstateStreetOption[];
  clarificationNote?: string | null;
}

export function JoinWizard({
  userId,
  initialAvatarUrl,
  initialData,
  skills,
  streets,
  clarificationNote,
}: JoinWizardProps) {
  const router = useRouter();
  const reduce = useShouldReduceMotion();
  const [step, setStep] = React.useState<number>(1);
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const [form, setForm] = React.useState<ApplicationPayload>(initialData);
  const [customInterestInput, setCustomInterestInput] = React.useState(() =>
    initialData.interests
      .filter(
        (item) => !(INTEREST_OPTIONS as readonly string[]).includes(item),
      )
      .join(", "),
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [usernameStatus, setUsernameStatus] = React.useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");
  const [banner, setBanner] = React.useState<{
    variant: "success" | "error" | "info";
    message: string;
  } | null>(null);
  const [savingDraft, setSavingDraft] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedDone, setSubmittedDone] = React.useState(false);
  const [issuedMemberNo, setIssuedMemberNo] = React.useState<string | null>(
    null,
  );

  const stepHeadingRef = React.useRef<HTMLHeadingElement>(null);

  const moveToStep = React.useCallback((nextStep: number) => {
    setStep((prev) => {
      setDirection(nextStep >= prev ? 1 : -1);
      return nextStep;
    });
    setBanner(null);
    window.requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  }, []);

  const updateField = <K extends keyof ApplicationPayload>(
    key: K,
    value: ApplicationPayload[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const toggleArrayValue = (
    key: "skills" | "interests" | "committee_interests",
    value: string,
  ) => {
    setForm((prev) => {
      const current = prev[key];
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      return { ...prev, [key]: next };
    });
  };

  const buildPayload = React.useCallback((): ApplicationPayload => {
    const presetInterests = form.interests.filter((item) =>
      (INTEREST_OPTIONS as readonly string[]).includes(item),
    );
    const customList = customInterestInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    return {
      ...form,
      username: normalizeUsername(form.username),
      interests: Array.from(new Set([...presetInterests, ...customList])).slice(
        0,
        20,
      ),
    };
  }, [customInterestInput, form]);

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (form.full_name.trim().length < 2) {
        nextErrors.full_name = "Please provide your full name.";
      }
      if (form.username.trim()) {
        const cleanUser = normalizeUsername(form.username);
        if (!isValidUsernameFormat(cleanUser)) {
          nextErrors.username =
            "Use 3–30 lowercase letters, numbers, dots, or underscores.";
        } else if (usernameStatus === "taken") {
          nextErrors.username = `@${cleanUser} is already taken.`;
        }
      }
      if (!phoneFieldSchema.safeParse(form.phone).success) {
        nextErrors.phone = "Please provide a valid phone number.";
      }
      if (!form.whatsapp_same_as_phone && form.whatsapp_number.trim()) {
        if (!optionalPhoneSchema.safeParse(form.whatsapp_number).success) {
          nextErrors.whatsapp_number = "Enter a valid WhatsApp number.";
        }
      }
      if (!optionalEmailSchema.safeParse(form.email).success) {
        nextErrors.email = "Enter a valid email or leave blank.";
      }
    }

    if (targetStep === 2) {
      if (form.date_of_birth.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(form.date_of_birth)) {
        nextErrors.date_of_birth = "Please enter a valid date of birth.";
      }
      if (form.gender && !genderSchema.safeParse(form.gender).success) {
        nextErrors.gender = "Please select a valid gender option.";
      }
      if (form.street_name.trim().length < 2) {
        nextErrors.street_name =
          "Please select your Trademore Estate street.";
      }
      if (form.house_number.trim().length < 1) {
        nextErrors.house_number = "Please enter your house or plot number.";
      }
    }

    if (targetStep === 3) {
      if (
        form.academic_level &&
        !academicLevelSchema.safeParse(form.academic_level).success
      ) {
        nextErrors.academic_level = "Please select a valid academic level.";
      }
      if (form.social_link.trim()) {
        if (!optionalSocialLinkSchema.safeParse(form.social_link).success) {
          nextErrors.social_link = "Enter a valid URL.";
        }
      }
      if (!form.ndpa_consent) {
        nextErrors.ndpa_consent =
          "You must consent to the NDPA data privacy notice to apply.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    moveToStep(Math.min(3, step + 1));
  };

  const handleBack = () => {
    setErrors({});
    moveToStep(Math.max(1, step - 1));
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    setBanner(null);
    try {
      const result = await saveMembershipDraftAction(buildPayload());
      if (result.success) {
        setBanner({
          variant: "success",
          message: result.message ?? "Draft saved.",
        });
      } else {
        setBanner({
          variant: "error",
          message: result.error ?? "Could not save draft.",
        });
      }
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(1)) {
      moveToStep(1);
      return;
    }
    if (!validateStep(2)) {
      moveToStep(2);
      return;
    }
    if (!validateStep(3)) {
      return;
    }

    setSubmitting(true);
    setBanner(null);
    try {
      const result = await submitMembershipApplicationAction(buildPayload());
      if (result.success) {
        setIssuedMemberNo(result.membershipNumber ?? null);
        setSubmittedDone(true);
        router.refresh();
      } else {
        if (result.fieldErrors) {
          setErrors(result.fieldErrors);
        }
        setBanner({
          variant: "error",
          message:
            result.error ??
            "Could not complete your registration. Please review your details.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedDone) {
    return (
      <Card className="border-[#b7dfc2] bg-[#e8f5ec]/60">
        <CardContent className="space-y-5 p-6 sm:p-8" role="status">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 size-6 shrink-0 text-[#14532d]"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-[#14532d]">
                Membership activated!
              </h2>
              <p className="text-sm leading-relaxed text-[#14532d]/90 sm:text-base">
                Welcome, <strong>{form.full_name}</strong>! Your TPYA membership
                is now <strong>Active &amp; Verified</strong>
                {issuedMemberNo ? (
                  <>
                    {" "}with membership ID{" "}
                    <strong className="font-mono">{issuedMemberNo}</strong>
                  </>
                ) : null}
                . Your QR-verifiable Digital Membership Card is ready immediately.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/member/membership"
              className={buttonStyles({ variant: "orange", pill: true })}
            >
              <span>Open Digital Membership Card</span>
            </Link>
            <Link
              href="/member/dashboard"
              className={buttonStyles({ variant: "outline", pill: true })}
            >
              <span>Go to Member Dashboard</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {clarificationNote && (
        <ToastBanner
          variant="warning"
          title="Clarification Requested by Membership Committee"
          message={clarificationNote}
        />
      )}

      {/* Progress Indicator */}
      <nav aria-label="Progress" className="space-y-2.5">
        <AnimatedProgressBar
          percentage={(step / REGISTRATION_STEPS.length) * 100}
          ariaLabel={`Application step ${step} of ${REGISTRATION_STEPS.length}`}
          className="h-2 w-full overflow-hidden rounded-full bg-[#E5F0D5]"
          barClassName="h-full w-full origin-left rounded-full bg-[#D64215]"
        />
        <ol className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {REGISTRATION_STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isDone = step > item.id;
            return (
              <li
                key={item.id}
                aria-current={isCurrent ? "step" : undefined}
                className={[
                  "flex min-w-0 items-center justify-center gap-1.5 rounded-2xl border px-2 py-2 text-xs sm:justify-start sm:gap-2 sm:px-3 sm:py-2.5 sm:text-sm",
                  isCurrent
                    ? "border-[#D64215] bg-[#FFF1EB] font-semibold text-[#B5340E] shadow-xs"
                    : isDone
                      ? "border-[#1C4425]/25 bg-[#E5F0D5] font-medium text-[#1C4425]"
                      : "border-border bg-surface text-muted",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex size-5 sm:size-6 shrink-0 items-center justify-center rounded-full text-[11px] sm:text-xs font-bold",
                    isCurrent
                      ? "bg-[#D64215] text-white"
                      : isDone
                        ? "bg-[#1C4425] text-white"
                        : "border border-border bg-canvas text-muted",
                  ].join(" ")}
                  aria-hidden="true"
                >
                  {isDone ? <Check className="size-3 sm:size-3.5" /> : item.id}
                </span>
                <span className="truncate leading-tight sm:hidden">{item.short}</span>
                <span className="hidden leading-tight sm:inline">{item.title}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {banner && <ToastBanner variant={banner.variant} message={banner.message} />}

      <Card>
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              ref={stepHeadingRef}
              tabIndex={-1}
              className="font-display text-lg font-semibold tracking-tight text-ink focus:outline-none sm:text-xl"
            >
              Step {step} of 3: {REGISTRATION_STEPS[step - 1].title}
            </h2>
            <Badge variant="neutral">Trademore Estate, Ubani</Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <AutoHeight deps={[step, Object.keys(errors).length]}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={
                    reduce
                      ? { opacity: 0 }
                      : { opacity: 0, x: direction * motionTokens.shift.step }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    reduce
                      ? { opacity: 0 }
                      : { opacity: 0, x: direction * -motionTokens.shift.step }
                  }
                  transition={
                    reduce
                      ? { duration: 0.12 }
                      : { duration: 0.24, ease: motionTokens.ease.out }
                  }
                >
                  <RegistrationSteps
                    step={step}
                    mode="wizard"
                    form={buildPayload()}
                    errors={errors}
                    skills={skills}
                    streets={streets}
                    customInterestInput={customInterestInput}
                    onCustomInterestInputChange={setCustomInterestInput}
                    updateField={updateField}
                    toggleArrayValue={toggleArrayValue}
                    onJumpToStep={moveToStep}
                    signedInUserId={userId}
                    signedInAvatarUrl={initialAvatarUrl}
                    initialUsername={initialData.username}
                    onUsernameStatusChange={setUsernameStatus}
                  />
                </motion.div>
              </AnimatePresence>
            </AutoHeight>

            <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                {step > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    pill
                    onClick={handleBack}
                    disabled={savingDraft || submitting}
                    className="w-full sm:w-auto"
                  >
                    <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  pill
                  onClick={handleSaveDraft}
                  loading={savingDraft}
                  disabled={submitting}
                  className="w-full sm:w-auto"
                >
                  <Save className="size-4 shrink-0" aria-hidden="true" />
                  <span>Save Draft</span>
                </Button>
              </div>

              <div className="w-full sm:w-auto">
                {step < 3 ? (
                  <Button
                    key="wiz-btn-next"
                    type="button"
                    variant="orange"
                    pill
                    onClick={handleNext}
                    className="w-full sm:w-auto"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    key="wiz-btn-submit"
                    type="submit"
                    variant="orange"
                    pill
                    loading={submitting}
                    disabled={savingDraft}
                    className="w-full sm:w-auto"
                  >
                    <Send className="size-4 shrink-0" aria-hidden="true" />
                    <span>Complete &amp; Activate Membership</span>
                  </Button>
                )}
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
