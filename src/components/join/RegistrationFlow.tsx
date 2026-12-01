"use client";

import * as React from "react";
import Image from "next/image";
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
  Send,
} from "@/components/icons";
import {
  Button,
  SparkAccent,
  StickerBadge,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";
import {
  registerAndSubmitApplicationAction,
  type ApplicationPayload,
  type RegistrationPayload,
} from "@/app/join/actions";
import { updateAvatarAction } from "@/app/member/profile/actions";
import { createClient } from "@/lib/supabase/client";
import {
  isValidUsernameFormat,
  normalizePhoneNumber,
  normalizeUsername,
} from "@/lib/format";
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

export interface RegistrationFlowProps {
  skills: SkillOption[];
  streets: EstateStreetOption[];
}

const INITIAL_FORM: ApplicationPayload = {
  full_name: "",
  username: "",
  phone: "",
  whatsapp_same_as_phone: true,
  whatsapp_number: "",
  email: "",
  date_of_birth: "",
  gender: "",
  state_of_origin: "",
  street_name: "",
  house_number: "",
  estate_zone: "",
  residency_status: "resident_tenant",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  academic_level: "",
  occupation: "",
  employment_status: "",
  industry: "",
  education_qualification: "",
  social_link: "",
  bio: "",
  skills: [],
  interests: [],
  committee_interests: [],
  owns_business: false,
  directory_opt_in: false,
  ndpa_consent: false,
};

function mergeInterests(
  selected: string[],
  customInput: string,
): string[] {
  const extra = customInput
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  return Array.from(new Set([...selected, ...extra])).slice(0, 20);
}

export function RegistrationFlow({ skills, streets }: RegistrationFlowProps) {
  const router = useRouter();
  const reduce = useShouldReduceMotion();
  const [step, setStep] = React.useState(1);
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const [form, setForm] = React.useState<ApplicationPayload>(INITIAL_FORM);
  const [password, setPassword] = React.useState("");
  const [customInterestInput, setCustomInterestInput] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [usernameStatus, setUsernameStatus] = React.useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = React.useState<string | null>(
    null,
  );
  const [avatarError, setAvatarError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [completedState, setCompletedState] = React.useState<{
    fullName: string;
    username: string;
    membershipNumber?: string;
    avatarWarning?: string;
  } | null>(null);

  const stepHeadingRef = React.useRef<HTMLHeadingElement>(null);

  React.useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  const moveToStep = React.useCallback((nextStep: number) => {
    setStep((prev) => {
      setDirection(nextStep >= prev ? 1 : -1);
      return nextStep;
    });
    setSubmitError(null);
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
        const next = { ...prev };
        delete next[key];
        return next;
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

  const handleSelectAvatarFile = (
    file: File | null,
    validationError?: string,
  ) => {
    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    if (!file) {
      setAvatarFile(null);
      setAvatarPreviewUrl(null);
      setAvatarError(validationError ?? null);
      return;
    }
    setAvatarError(null);
    setAvatarFile(file);
    setAvatarPreviewUrl(URL.createObjectURL(file));
  };

  const validateStep = (targetStep: number): Record<string, string> => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (form.full_name.trim().length < 2) {
        nextErrors.full_name = "Please provide your full name.";
      }
      const cleanUser = normalizeUsername(form.username);
      if (!isValidUsernameFormat(cleanUser)) {
        nextErrors.username =
          "Use 3–30 lowercase letters, numbers, dots, or underscores.";
      } else if (usernameStatus === "taken") {
        nextErrors.username = `@${cleanUser} is already taken.`;
      }
      const phoneRes = phoneFieldSchema.safeParse(form.phone);
      if (!phoneRes.success) {
        nextErrors.phone =
          phoneRes.error.issues[0]?.message ?? "Enter a valid phone number.";
      }
      if (!form.whatsapp_same_as_phone && form.whatsapp_number.trim()) {
        const waRes = optionalPhoneSchema.safeParse(form.whatsapp_number);
        if (!waRes.success) {
          nextErrors.whatsapp_number =
            waRes.error.issues[0]?.message ?? "Enter a valid WhatsApp number.";
        }
      }
      const emailRes = optionalEmailSchema.safeParse(form.email);
      if (!emailRes.success) {
        nextErrors.email =
          emailRes.error.issues[0]?.message ?? "Enter a valid email or leave blank.";
      }
      if (password.length < 8) {
        nextErrors.password = "Password must be at least 8 characters.";
      }
    }

    if (targetStep === 2) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date_of_birth)) {
        nextErrors.date_of_birth = "Please select your date of birth.";
      } else {
        const dt = new Date(`${form.date_of_birth}T00:00:00Z`);
        if (
          Number.isNaN(dt.getTime()) ||
          dt >= new Date() ||
          dt.getUTCFullYear() < 1940
        ) {
          nextErrors.date_of_birth = "Please enter a valid past date of birth.";
        }
      }
      if (!genderSchema.safeParse(form.gender).success) {
        nextErrors.gender = "Please select a gender option.";
      }
      if (form.bio.length > 600) {
        nextErrors.bio = "Profile description must be 600 characters or shorter.";
      }
      if (form.street_name.trim().length < 2) {
        nextErrors.street_name =
          "Please select your Trademore Estate street.";
      }
      if (form.house_number.trim().length < 1) {
        nextErrors.house_number = "Please enter your house or plot number.";
      }
      if (form.emergency_contact_phone.trim()) {
        const emRes = optionalPhoneSchema.safeParse(
          form.emergency_contact_phone,
        );
        if (!emRes.success) {
          nextErrors.emergency_contact_phone =
            emRes.error.issues[0]?.message ??
            "Enter a valid emergency phone number.";
        }
      }
    }

    if (targetStep === 3) {
      if (!academicLevelSchema.safeParse(form.academic_level).success) {
        nextErrors.academic_level = "Please select your academic level.";
      }
      if (form.occupation.trim().length < 2) {
        nextErrors.occupation =
          "Please enter your occupation, trade, or course of study.";
      }
      if (form.social_link.trim()) {
        const linkRes = optionalSocialLinkSchema.safeParse(form.social_link);
        if (!linkRes.success) {
          nextErrors.social_link =
            linkRes.error.issues[0]?.message ?? "Enter a valid URL.";
        }
      }
      if (!form.ndpa_consent) {
        nextErrors.ndpa_consent =
          "You must consent to the NDPA data privacy notice to continue.";
      }
    }

    return nextErrors;
  };

  const handleNext = () => {
    const stepErrors = validateStep(step);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) return;
    moveToStep(Math.min(3, step + 1));
  };

  const handleBack = () => {
    setErrors({});
    moveToStep(Math.max(1, step - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    for (const s of [1, 2, 3]) {
      const stepErrs = validateStep(s);
      if (Object.keys(stepErrs).length > 0) {
        setErrors(stepErrs);
        if (s !== step) {
          moveToStep(s);
        }
        return;
      }
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const mergedInterests = mergeInterests(
        form.interests.filter((item) =>
          (INTEREST_OPTIONS as readonly string[]).includes(item),
        ),
        customInterestInput,
      );
      const payload: RegistrationPayload = {
        ...form,
        password,
        username: normalizeUsername(form.username),
        phone: normalizePhoneNumber(form.phone) ?? form.phone.trim(),
        interests: mergedInterests,
      };

      const result = await registerAndSubmitApplicationAction(payload);
      if (!result.success) {
        if (result.fieldErrors) {
          setErrors(result.fieldErrors);
          const keys = Object.keys(result.fieldErrors);
          if (
            keys.some((k) =>
              [
                "full_name",
                "username",
                "phone",
                "whatsapp_number",
                "email",
                "password",
              ].includes(k),
            )
          ) {
            moveToStep(1);
          } else if (
            keys.some((k) =>
              [
                "date_of_birth",
                "gender",
                "bio",
                "state_of_origin",
                "street_name",
                "house_number",
                "estate_zone",
                "residency_status",
                "emergency_contact_phone",
              ].includes(k),
            )
          ) {
            moveToStep(2);
          }
        }
        setSubmitError(
          result.error ??
            "Could not complete registration. Please check your details.",
        );
        return;
      }

      let avatarWarning: string | undefined;
      if (avatarFile && result.userId) {
        try {
          const supabase = createClient();
          const rawExt = avatarFile.name.split(".").pop()?.toLowerCase() || "jpg";
          const ext = ["jpg", "jpeg", "png", "webp", "gif"].includes(rawExt)
            ? rawExt
            : "jpg";
          const objectPath = `${result.userId}/avatar-${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("public-media")
            .upload(objectPath, avatarFile, {
              contentType: avatarFile.type,
              upsert: false,
            });

          if (upErr) {
            avatarWarning =
              "Your account is active, though the profile photo upload could not finish now. You can upload it anytime in My Profile.";
          } else {
            const { data: urlData } = supabase.storage
              .from("public-media")
              .getPublicUrl(objectPath);
            await updateAvatarAction(urlData.publicUrl, objectPath);
          }
        } catch {
          avatarWarning =
            "Your account is active, though the profile photo upload could not finish now. You can upload it anytime in My Profile.";
        }
      }

      setCompletedState({
        fullName: form.full_name.trim(),
        username: normalizeUsername(form.username),
        membershipNumber: result.membershipNumber,
        avatarWarning,
      });
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  if (completedState) {
    return (
      <div
        role="status"
        className="mx-auto w-full max-w-xl rounded-3xl border border-[#b7dfc2] bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#E5F0D5] text-[#1C4425]">
              <CheckCircle2 className="size-7" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1">
              <StickerBadge variant="lime" tilt="left">
                Membership Active
              </StickerBadge>
              <h1 className="font-display pt-1 text-2xl font-extrabold tracking-tight text-[#1C4425]">
                Welcome to TPYA, {completedState.fullName}!
              </h1>
              <p className="text-sm text-[#4A6158]">
                Username:{" "}
                <strong className="font-semibold text-[#1C4425]">
                  @{completedState.username}
                </strong>{" "}
                · Status: <strong className="text-[#14532d]">Active Member</strong>
                {completedState.membershipNumber ? (
                  <>
                    {" "}· ID:{" "}
                    <strong className="font-mono text-[#1C4425]">
                      {completedState.membershipNumber}
                    </strong>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#385147] sm:text-base">
            Your Trademore Estate youth membership is now active immediately — no
            waiting or manual approval needed. Your official TPYA membership number
            and QR-verifiable Digital ID Card are ready in your Member Portal.
          </p>

          {completedState.avatarWarning && (
            <ToastBanner
              variant="warning"
              message={completedState.avatarWarning}
            />
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/member/membership"
              className={buttonStyles({
                variant: "orange",
                pill: true,
                size: "lg",
              })}
            >
              <span>Open Digital Membership Card</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/member/dashboard"
              className={buttonStyles({
                variant: "outline",
                pill: true,
                size: "lg",
              })}
            >
              <span>Open Member Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl rounded-3xl border border-[#1C4425]/12 bg-white p-5 shadow-sm sm:p-8">
      {/* Compact Youth App Header */}
      <div className="mb-5 flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <StickerBadge
              variant="orange"
              tilt="left"
              className="bg-[#D64215] text-white"
            >
              Step {step} of 3
            </StickerBadge>
            <SparkAccent color="yellow" className="size-5" />
          </div>
          <h1
            ref={stepHeadingRef}
            tabIndex={-1}
            className="font-display pt-1 text-2xl font-extrabold tracking-tight text-[#1C4425] focus:outline-none sm:text-3xl"
          >
            Join TPYA
          </h1>
          <p className="text-xs text-[#4A6158] sm:text-sm">
            {REGISTRATION_STEPS[step - 1].hint}
          </p>
        </div>

        <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7]">
          <Image
            src="/illustrations/hub-membership.jpg"
            alt=""
            fill
            sizes="56px"
            className="object-cover"
          />
        </div>
      </div>

      {/* Progress Bar & Step Pills */}
      <nav aria-label="Progress" className="mb-6 space-y-2.5">
        <AnimatedProgressBar
          percentage={(step / REGISTRATION_STEPS.length) * 100}
          ariaLabel={`Registration step ${step} of ${REGISTRATION_STEPS.length}`}
          className="h-2 w-full overflow-hidden rounded-full bg-[#E5F0D5]"
          barClassName="h-full w-full origin-left rounded-full bg-[#D64215]"
        />
        <ol className="grid grid-cols-3 gap-1.5">
          {REGISTRATION_STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isDone = step > item.id;
            return (
              <li
                key={item.id}
                aria-current={isCurrent ? "step" : undefined}
                className={[
                  "flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center text-[11px] font-semibold sm:flex-row sm:gap-1.5 sm:px-2.5 sm:py-2 sm:text-xs",
                  isCurrent
                    ? "border-[#D64215] bg-[#FFF1EB] text-[#B5340E]"
                    : isDone
                      ? "border-[#1C4425]/20 bg-[#E5F0D5] text-[#1C4425]"
                      : "border-[#DCE8CB] bg-[#F1F8E7]/40 text-[#4A6158]",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className={[
                    "flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                    isCurrent
                      ? "bg-[#D64215] text-white"
                      : isDone
                        ? "bg-[#1C4425] text-white"
                        : "bg-white text-[#4A6158]",
                  ].join(" ")}
                >
                  {isDone ? <Check className="size-2.5" /> : item.id}
                </span>
                <span className="max-w-full truncate">{item.short}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {submitError && (
        <div className="mb-4">
          <ToastBanner variant="error" message={submitError} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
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
                  : { duration: 0.22, ease: motionTokens.ease.out }
              }
            >
              <RegistrationSteps
                step={step}
                mode="signup"
                form={form}
                password={password}
                onPasswordChange={(val) => {
                  setPassword(val);
                  if (errors.password) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.password;
                      return next;
                    });
                  }
                }}
                errors={errors}
                skills={skills}
                streets={streets}
                customInterestInput={customInterestInput}
                onCustomInterestInputChange={setCustomInterestInput}
                updateField={updateField}
                toggleArrayValue={toggleArrayValue}
                onJumpToStep={moveToStep}
                avatarPreviewUrl={avatarPreviewUrl}
                avatarError={avatarError}
                onSelectAvatarFile={handleSelectAvatarFile}
                onUsernameStatusChange={setUsernameStatus}
              />
            </motion.div>
          </AnimatePresence>
        </AutoHeight>

        {/* Step Navigation Footer */}
        <div className="flex flex-col gap-3 border-t border-[#E2E8E1] pt-5 sm:flex-row sm:items-center sm:justify-between">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              pill
              onClick={handleBack}
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              <span>Back</span>
            </Button>
          ) : (
            <span className="hidden sm:inline" />
          )}

          <div className="w-full sm:w-auto">
            {step < 3 ? (
              <Button
                key="reg-btn-continue"
                type="button"
                variant="orange"
                size="lg"
                pill
                onClick={handleNext}
                className="w-full sm:w-auto"
              >
                <span>Continue</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                key="reg-btn-submit"
                type="submit"
                variant="orange"
                size="lg"
                pill
                loading={submitting}
                className="w-full sm:w-auto"
              >
                <Send className="size-4 shrink-0" aria-hidden="true" />
                <span>Complete Registration &amp; Join</span>
              </Button>
            )}
          </div>
        </div>
      </form>

      <p className="mt-5 border-t border-[#E2E8E1] pt-4 text-center text-sm text-[#4A6158]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-semibold text-[#D64215] underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
