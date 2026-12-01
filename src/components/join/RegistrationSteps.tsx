"use client";

import * as React from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Loader2,
  Trash2,
  User,
} from "@/components/icons";
import {
  FormField,
  Input,
  PasswordInput,
  Select,
  Textarea,
} from "@/components/ui";
import { AvatarUpload } from "@/components/member/AvatarUpload";
import {
  ACADEMIC_LEVEL_OPTIONS,
  COMMITTEE_OPTIONS,
  EMPLOYMENT_OPTIONS,
  GENDER_OPTIONS,
  INTEREST_OPTIONS,
  NIGERIAN_STATES,
  RESIDENCY_OPTIONS,
} from "@/lib/profile-options";
import {
  ACADEMIC_LEVEL_LABELS,
  GENDER_LABELS,
  isValidUsernameFormat,
  normalizeUsername,
} from "@/lib/format";
import { checkUsernameAvailabilityAction, type ApplicationPayload } from "@/app/join/actions";
import {
  buildStreetSelectOptions,
  matchCanonicalStreetName,
  type EstateStreetOption,
} from "@/lib/streets";

export interface SkillOption {
  id: string;
  name: string;
  category: string;
}

export const REGISTRATION_STEPS = [
  {
    id: 1,
    short: "Account",
    title: "Account & Contact",
    hint: "Use your phone number & username — email is optional.",
  },
  {
    id: 2,
    short: "About",
    title: "Profile & Estate Address",
    hint: "Add your photo, personal details, and private estate address.",
  },
  {
    id: 3,
    short: "Finish",
    title: "Study, Work & Interests",
    hint: "Share your studies, occupation, and interests to finish.",
  },
] as const;

export interface RegistrationStepsProps {
  step: number;
  mode: "signup" | "wizard";
  form: ApplicationPayload;
  password?: string;
  onPasswordChange?: (value: string) => void;
  errors: Record<string, string>;
  skills: SkillOption[];
  streets: EstateStreetOption[];
  customInterestInput: string;
  onCustomInterestInputChange: (val: string) => void;
  updateField: <K extends keyof ApplicationPayload>(
    key: K,
    value: ApplicationPayload[K],
  ) => void;
  toggleArrayValue: (
    key: "skills" | "interests" | "committee_interests",
    value: string,
  ) => void;
  onJumpToStep: (targetStep: number) => void;
  // Local avatar picker props for unauthenticated registration
  avatarPreviewUrl?: string | null;
  avatarError?: string | null;
  onSelectAvatarFile?: (file: File | null, errorMessage?: string) => void;
  // Signed-in avatar upload props
  signedInUserId?: string;
  signedInAvatarUrl?: string | null;
  // Username availability props
  initialUsername?: string;
  onUsernameStatusChange?: (status: "idle" | "checking" | "available" | "taken") => void;
}

const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

function computeYouthAgeHint(dob: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const birth = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birth.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < birth.getUTCDate())
  ) {
    age -= 1;
  }
  if (age < 15) {
    return "Note: TPYA youth membership is generally for young residents aged 18–35.";
  }
  if (age > 35) {
    return "Note: TPYA full youth membership is generally for ages 18–35 (special associate review may apply).";
  }
  return null;
}

export function RegistrationSteps({
  step,
  mode,
  form,
  password = "",
  onPasswordChange,
  errors,
  skills,
  streets,
  customInterestInput,
  onCustomInterestInputChange,
  updateField,
  toggleArrayValue,
  onJumpToStep,
  avatarPreviewUrl,
  avatarError,
  onSelectAvatarFile,
  signedInUserId,
  signedInAvatarUrl,
  initialUsername = "",
  onUsernameStatusChange,
}: RegistrationStepsProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [usernameStatus, setUsernameStatus] = React.useState<{
    state: "idle" | "checking" | "available" | "taken";
    message?: string;
  }>({ state: "idle" });

  const skillsByCategory = React.useMemo(() => {
    const groups = new Map<string, SkillOption[]>();
    for (const s of skills) {
      const list = groups.get(s.category) ?? [];
      list.push(s);
      groups.set(s.category, list);
    }
    return Array.from(groups.entries());
  }, [skills]);

  const streetOptions = React.useMemo(
    () => buildStreetSelectOptions(streets, form.street_name),
    [streets, form.street_name],
  );
  const selectedStreetValue = matchCanonicalStreetName(
    streets,
    form.street_name,
  );

  const setStatusAndNotify = React.useCallback(
    (
      nextState: "idle" | "checking" | "available" | "taken",
      message?: string,
    ) => {
      setUsernameStatus({ state: nextState, message });
      onUsernameStatusChange?.(nextState);
    },
    [onUsernameStatusChange],
  );

  const handleUsernameBlur = async () => {
    const clean = normalizeUsername(form.username);
    if (!clean) {
      setStatusAndNotify("idle");
      return;
    }
    if (clean !== form.username) {
      updateField("username", clean);
    }
    if (
      mode === "wizard" &&
      initialUsername &&
      clean === normalizeUsername(initialUsername)
    ) {
      setStatusAndNotify("available", "Current username kept.");
      return;
    }
    if (!isValidUsernameFormat(clean)) {
      setStatusAndNotify(
        "taken",
        "Use 3–30 lowercase letters, numbers, dots, or underscores.",
      );
      return;
    }

    setStatusAndNotify("checking", "Checking availability…");
    const res = await checkUsernameAvailabilityAction(clean);
    if (res.available) {
      setStatusAndNotify("available", `@${clean} is available.`);
    } else {
      setStatusAndNotify(
        "taken",
        res.reason || `@${clean} is already taken.`,
      );
    }
  };

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onSelectAvatarFile) return;

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      onSelectAvatarFile(null, "Please select a JPEG, PNG, WebP, or GIF image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      onSelectAvatarFile(null, "Profile picture must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    onSelectAvatarFile(file, undefined);
  };

  const youthAgeHint = computeYouthAgeHint(form.date_of_birth);
  const selectedSkillNames = skills
    .filter((s) => form.skills.includes(s.id))
    .map((s) => s.name);

  if (step === 1) {
    return (
      <div className="space-y-4">
        <FormField
          id="reg-full-name"
          label="Full Name"
          required
          error={errors.full_name}
        >
          <Input
            name="full_name"
            value={form.full_name}
            onChange={(e) => updateField("full_name", e.target.value)}
            autoComplete="name"
            placeholder="e.g. Chidi Okafor"
            enterKeyHint="next"
            required
            hasError={Boolean(errors.full_name)}
          />
        </FormField>

        <FormField
          id="reg-username"
          label="Username"
          hint="3–30 lowercase letters, numbers, dots, or underscores. You can also sign in with this."
          required
          error={
            errors.username ||
            (usernameStatus.state === "taken" ? usernameStatus.message : undefined)
          }
        >
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-[#4A6158]"
            >
              @
            </span>
            <Input
              name="username"
              value={form.username}
              onChange={(e) => {
                const next = e.target.value.replace(/^@+/, "").toLowerCase();
                updateField("username", next);
                if (usernameStatus.state !== "idle") {
                  setStatusAndNotify("idle");
                }
              }}
              onBlur={handleUsernameBlur}
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="chidi.okafor"
              enterKeyHint="next"
              required
              className="pl-8"
              hasError={
                Boolean(errors.username) || usernameStatus.state === "taken"
              }
            />
          </div>
          {usernameStatus.state === "checking" && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#4A6158]">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              <span>{usernameStatus.message}</span>
            </p>
          )}
          {usernameStatus.state === "available" && !errors.username && (
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#1C4425]">
              <Check className="size-3.5 text-[#1C4425]" aria-hidden="true" />
              <span>{usernameStatus.message}</span>
            </p>
          )}
        </FormField>

        <FormField
          id="reg-phone"
          label="Phone Number"
          hint="Compulsory — used to verify your account and sign in."
          required
          error={errors.phone}
        >
          <Input
            name="phone"
            type="tel"
            inputMode="tel"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            autoComplete="tel"
            placeholder="e.g. 0803 123 4567"
            enterKeyHint="next"
            required
            hasError={Boolean(errors.phone)}
          />
        </FormField>

        <div className="space-y-2.5">
          <label
            htmlFor="reg-wa-same"
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border border-[#DCE8CB] bg-[#F1F8E7]/70 px-3.5 py-2.5 text-sm font-medium text-[#1C4425]"
          >
            <input
              id="reg-wa-same"
              type="checkbox"
              checked={form.whatsapp_same_as_phone}
              onChange={(e) =>
                updateField("whatsapp_same_as_phone", e.target.checked)
              }
              className="size-4.5 shrink-0 accent-[#D64215]"
            />
            <span>Same phone number is on WhatsApp</span>
          </label>

          {!form.whatsapp_same_as_phone && (
            <FormField
              id="reg-whatsapp"
              label="WhatsApp Number (Optional)"
              error={errors.whatsapp_number}
            >
              <Input
                name="whatsapp_number"
                type="tel"
                inputMode="tel"
                value={form.whatsapp_number}
                onChange={(e) => updateField("whatsapp_number", e.target.value)}
                autoComplete="tel"
                placeholder="e.g. 0809 987 6543"
                enterKeyHint="next"
                hasError={Boolean(errors.whatsapp_number)}
              />
            </FormField>
          )}
        </div>

        <FormField
          id="reg-email"
          label="Email Address (Optional)"
          hint="Optional — helpful for email updates or password recovery."
          error={errors.email}
        >
          <Input
            name="email"
            type="email"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com (optional)"
            enterKeyHint={mode === "signup" ? "next" : "done"}
            hasError={Boolean(errors.email)}
          />
        </FormField>

        {mode === "signup" && (
          <FormField
            id="reg-password"
            label="Create Password"
            hint="At least 8 characters."
            required
            error={errors.password}
          >
            <PasswordInput
              name="password"
              value={password}
              onChange={(e) => onPasswordChange?.(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              placeholder="Choose a strong password"
              enterKeyHint="next"
              required
              hasError={Boolean(errors.password)}
            />
          </FormField>
        )}
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="space-y-5">
        {mode === "wizard" && signedInUserId ? (
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#1C4425]">
              Profile Picture (Optional)
            </p>
            <AvatarUpload
              userId={signedInUserId}
              fullName={form.full_name || "TPYA Member"}
              initialAvatarUrl={signedInAvatarUrl}
            />
          </div>
        ) : (
          <div className="space-y-2 rounded-2xl border border-[#DCE8CB] bg-[#F1F8E7]/65 p-4">
            <span className="block text-sm font-semibold text-[#1C4425]">
              Profile Picture (Optional)
            </span>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#E5F0D5] text-[#1C4425] shadow-sm">
                {avatarPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarPreviewUrl}
                    alt="Selected profile picture preview"
                    className="size-full object-cover"
                  />
                ) : (
                  <User className="size-8" aria-hidden="true" />
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="reg-avatar-file"
                    className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#1C4425]/25 bg-white px-4 py-2 text-sm font-semibold text-[#1C4425] transition-colors hover:bg-[#E5F0D5]"
                  >
                    <Camera className="size-4" aria-hidden="true" />
                    <span>
                      {avatarPreviewUrl ? "Change Photo" : "Choose Photo"}
                    </span>
                  </label>
                  <input
                    ref={fileInputRef}
                    id="reg-avatar-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleLocalFileChange}
                    className="sr-only"
                  />
                  {avatarPreviewUrl && onSelectAvatarFile && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAvatarFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#B5340E] hover:bg-[#FFF1EB]"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#4A6158]">
                  JPEG, PNG, WebP, or GIF up to 5 MB. Used on your TPYA Digital
                  ID Card.
                </p>
                {avatarError && (
                  <p role="alert" className="text-xs font-medium text-[#b42318]">
                    {avatarError}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <FormField
          id="reg-dob"
          label="Date of Birth"
          hint={
            youthAgeHint ??
            "Kept strictly private for youth eligibility verification."
          }
          required
          error={errors.date_of_birth}
        >
          <Input
            name="date_of_birth"
            type="date"
            value={form.date_of_birth}
            onChange={(e) => updateField("date_of_birth", e.target.value)}
            autoComplete="bday"
            enterKeyHint="next"
            required
            hasError={Boolean(errors.date_of_birth)}
          />
        </FormField>

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-[#1C4425]">
            Gender <span className="text-[#b42318]">*</span>
          </legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {GENDER_OPTIONS.map((opt) => {
              const checked = form.gender === opt.value;
              return (
                <label
                  key={opt.value}
                  className={[
                    "flex min-h-12 cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm transition-colors",
                    checked
                      ? "border-[#D64215] bg-[#FFF1EB] font-semibold text-[#1C4425]"
                      : "border-[#DCE8CB] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="gender"
                    value={opt.value}
                    checked={checked}
                    onChange={() => updateField("gender", opt.value)}
                    className="size-4.5 shrink-0 accent-[#D64215]"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
          {errors.gender && (
            <p role="alert" className="text-sm font-medium text-[#b42318]">
              {errors.gender}
            </p>
          )}
        </fieldset>

        <FormField
          id="reg-bio"
          label="Profile Description / Short Bio"
          hint={`Tell Trademore youth what you do or care about (${form.bio.length}/600).`}
          error={errors.bio}
        >
          <Textarea
            name="bio"
            rows={3}
            maxLength={600}
            value={form.bio}
            onChange={(e) => updateField("bio", e.target.value)}
            placeholder="e.g. Frontend builder living in Trademore Estate, passionate about youth tech mentorship and football."
          />
        </FormField>

        <FormField id="reg-state" label="State of Origin (Optional)">
          <Select
            name="state_of_origin"
            value={form.state_of_origin}
            onChange={(e) => updateField("state_of_origin", e.target.value)}
            placeholder="Select state (optional)"
            options={NIGERIAN_STATES.map((st) => ({ value: st, label: st }))}
          />
        </FormField>

        <div className="border-t border-[#DCE8CB] pt-5">
          <h2 className="font-display text-base font-bold text-[#1C4425]">
            Trademore Estate Residency
          </h2>
        </div>

        <div className="rounded-2xl border border-[#DCE8CB] bg-[#F1F8E7]/75 px-4 py-3 text-xs text-[#385147] sm:text-sm">
          <strong className="text-[#1C4425]">NDPA Private Residency:</strong> Your
          street name, house number, and emergency contact are visible only to
          authorised TPYA officers — never shown in public directories.
        </div>

        <FormField
          id="reg-street"
          label="Street Name (Trademore Estate, Ubani)"
          required
          error={errors.street_name}
        >
          <Select
            name="street_name"
            value={selectedStreetValue}
            onChange={(e) => updateField("street_name", e.target.value)}
            placeholder="Select your street..."
            options={streetOptions}
            required
            hasError={Boolean(errors.street_name)}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="reg-house"
            label="House / Plot / Flat Number"
            required
            error={errors.house_number}
          >
            <Input
              name="house_number"
              value={form.house_number}
              onChange={(e) => updateField("house_number", e.target.value)}
              autoComplete="address-line2"
              placeholder="e.g. House 14B, Flat 2"
              enterKeyHint="next"
              required
              hasError={Boolean(errors.house_number)}
            />
          </FormField>

          <FormField
            id="reg-zone"
            label="Estate Phase / Zone (Optional)"
            error={errors.estate_zone}
          >
            <Input
              name="estate_zone"
              value={form.estate_zone}
              onChange={(e) => updateField("estate_zone", e.target.value)}
              placeholder="e.g. Phase 1, Zone B"
              enterKeyHint="next"
            />
          </FormField>
        </div>

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-[#1C4425]">
            Residency Status <span className="text-[#b42318]">*</span>
          </legend>
          <div className="space-y-2">
            {RESIDENCY_OPTIONS.map((opt) => {
              const checked = form.residency_status === opt.value;
              return (
                <label
                  key={opt.value}
                  className={[
                    "flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors",
                    checked
                      ? "border-[#D64215] bg-[#FFF1EB]"
                      : "border-[#DCE8CB] bg-white hover:bg-[#F1F8E7]",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="residency_status"
                    value={opt.value}
                    checked={checked}
                    onChange={() => updateField("residency_status", opt.value)}
                    className="mt-1 size-5 shrink-0 accent-[#D64215]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[#1C4425]">
                      {opt.label}
                    </span>
                    <span className="block text-xs text-[#4A6158]">
                      {opt.hint}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="reg-emergency-name"
            label="Emergency Contact Name (Optional)"
          >
            <Input
              name="emergency_contact_name"
              value={form.emergency_contact_name}
              onChange={(e) =>
                updateField("emergency_contact_name", e.target.value)
              }
              placeholder="Next of kin / parent"
              enterKeyHint="next"
            />
          </FormField>

          <FormField
            id="reg-emergency-phone"
            label="Emergency Contact Phone (Optional)"
            error={errors.emergency_contact_phone}
          >
            <Input
              name="emergency_contact_phone"
              type="tel"
              inputMode="tel"
              value={form.emergency_contact_phone}
              onChange={(e) =>
                updateField("emergency_contact_phone", e.target.value)
              }
              placeholder="e.g. 0805 000 0000"
              enterKeyHint="done"
              hasError={Boolean(errors.emergency_contact_phone)}
            />
          </FormField>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="reg-academic-level"
          label="Academic Level"
          required
          error={errors.academic_level}
        >
          <Select
            name="academic_level"
            value={form.academic_level}
            onChange={(e) =>
              updateField(
                "academic_level",
                e.target.value as ApplicationPayload["academic_level"],
              )
            }
            placeholder="Select academic level"
            required
            hasError={Boolean(errors.academic_level)}
            options={ACADEMIC_LEVEL_OPTIONS}
          />
        </FormField>

        <FormField
          id="reg-qualification"
          label="Course / Trade Qualification (Optional)"
        >
          <Input
            name="education_qualification"
            value={form.education_qualification}
            onChange={(e) =>
              updateField("education_qualification", e.target.value)
            }
            placeholder="e.g. B.Sc. Computer Science, Fashion Craft"
            enterKeyHint="next"
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="reg-occupation"
          label="Occupation / Trade / Role"
          required
          error={errors.occupation}
        >
          <Input
            name="occupation"
            value={form.occupation}
            onChange={(e) => updateField("occupation", e.target.value)}
            autoComplete="organization-title"
            placeholder="e.g. UI Designer, Solar Tech, Student"
            enterKeyHint="next"
            required
            hasError={Boolean(errors.occupation)}
          />
        </FormField>

        <FormField id="reg-employment" label="Employment Status (Optional)">
          <Select
            name="employment_status"
            value={form.employment_status}
            onChange={(e) =>
              updateField(
                "employment_status",
                e.target.value as ApplicationPayload["employment_status"],
              )
            }
            options={EMPLOYMENT_OPTIONS}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="reg-industry" label="Industry / Sector (Optional)">
          <Input
            name="industry"
            value={form.industry}
            onChange={(e) => updateField("industry", e.target.value)}
            placeholder="e.g. Tech, Trade, Agriculture, Health"
            enterKeyHint="next"
          />
        </FormField>

        <FormField
          id="reg-social"
          label="Portfolio / Social Link (Optional)"
          error={errors.social_link}
        >
          <Input
            name="social_link"
            type="url"
            value={form.social_link}
            onChange={(e) => updateField("social_link", e.target.value)}
            placeholder="https://instagram.com/you or LinkedIn"
            enterKeyHint="next"
            hasError={Boolean(errors.social_link)}
          />
        </FormField>
      </div>

      {/* Interests pill checkboxes */}
      <fieldset className="space-y-3 rounded-2xl border border-[#DCE8CB] bg-[#F1F8E7]/50 p-4">
        <legend className="px-1 text-sm font-semibold text-[#1C4425]">
          Interests (tap to select)
        </legend>
        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((interest) => {
            const active = form.interests.includes(interest);
            return (
              <label
                key={interest}
                className={[
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
                  active
                    ? "border-[#D64215] bg-[#D64215] text-white shadow-xs"
                    : "border-[#DCE8CB] bg-white text-[#1C4425] hover:bg-[#E5F0D5]",
                ].join(" ")}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleArrayValue("interests", interest)}
                  className="sr-only"
                />
                {active && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
                <span>{interest}</span>
              </label>
            );
          })}
        </div>

        <FormField
          id="reg-custom-interests"
          label="Other Interests (comma-separated, optional)"
        >
          <Input
            name="interests_custom"
            value={customInterestInput}
            onChange={(e) => onCustomInterestInputChange(e.target.value)}
            placeholder="e.g. Photography, Robotics, Music"
            enterKeyHint="next"
          />
        </FormField>
      </fieldset>

      {skillsByCategory.length > 0 && (
        <fieldset className="space-y-3 rounded-2xl border border-[#DCE8CB] p-4">
          <legend className="px-1 text-sm font-semibold text-[#1C4425]">
            Skills You Bring (optional)
          </legend>
          <div className="space-y-3">
            {skillsByCategory.map(([categoryName, categorySkills]) => (
              <div key={categoryName} className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A6158]">
                  {categoryName}
                </p>
                <div className="flex flex-wrap gap-2">
                  {categorySkills.map((skill) => {
                    const active = form.skills.includes(skill.id);
                    return (
                      <label
                        key={skill.id}
                        className={[
                          "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                          active
                            ? "border-[#1C4425] bg-[#1C4425] text-white"
                            : "border-[#DCE8CB] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
                        ].join(" ")}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => toggleArrayValue("skills", skill.id)}
                          className="sr-only"
                        />
                        {active && <Check className="size-3 shrink-0" aria-hidden="true" />}
                        <span>{skill.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="space-y-2.5 rounded-2xl border border-[#DCE8CB] p-4">
        <legend className="px-1 text-sm font-semibold text-[#1C4425]">
          Committees You Might Support (optional)
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {COMMITTEE_OPTIONS.map((comm) => {
            const active = form.committee_interests.includes(comm);
            return (
              <label
                key={comm}
                className={[
                  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "border-[#1C4425] bg-[#E5F0D5] text-[#1C4425]"
                    : "border-[#DCE8CB] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
                ].join(" ")}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleArrayValue("committee_interests", comm)}
                  className="size-4.5 shrink-0 accent-[#D64215]"
                />
                <span>{comm}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-2.5">
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-[#DCE8CB] bg-[#F1F8E7]/60 p-3.5 text-sm font-medium text-[#1C4425]">
          <input
            type="checkbox"
            checked={form.owns_business}
            onChange={(e) => updateField("owns_business", e.target.checked)}
            className="size-5 shrink-0 accent-[#D64215]"
          />
          <span>
            I run or own a youth-led business or service in/around Trademore
            Estate
          </span>
        </label>

        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-[#DCE8CB] bg-[#F1F8E7]/60 p-3.5 text-sm font-medium text-[#1C4425]">
          <input
            type="checkbox"
            checked={form.directory_opt_in}
            onChange={(e) => updateField("directory_opt_in", e.target.checked)}
            className="size-5 shrink-0 accent-[#D64215]"
          />
          <span>
            List my public profile in the Member Directory
          </span>
        </label>
      </div>

      {/* Compact Quick Review */}
      <div className="space-y-3 rounded-2xl border border-[#DCE8CB] bg-[#F1F8E7]/75 p-4 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE8CB] pb-2">
          <h3 className="font-display font-bold text-[#1C4425]">
            Quick Registration Review
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(1)}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 text-xs font-semibold text-[#D64215] hover:bg-[#FFF1EB] hover:underline"
          >
            Edit Step 1
          </button>
        </div>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-[#4A6158]">Name &amp; Username</dt>
            <dd className="break-words font-semibold text-[#1C4425]">
              {form.full_name} ({form.username ? `@${form.username}` : "—"})
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[#4A6158]">Phone &amp; Email</dt>
            <dd className="font-semibold text-[#1C4425] break-all">
              {form.phone}
              {form.email ? ` · ${form.email}` : " · No email"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[#4A6158]">Identity</dt>
            <dd className="break-words font-semibold text-[#1C4425]">
              {form.gender ? GENDER_LABELS[form.gender] ?? form.gender : "—"} ·{" "}
              {form.date_of_birth || "—"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[#4A6158]">Trademore Address</dt>
            <dd className="break-words font-semibold text-[#1C4425]">
              {form.house_number}, {form.street_name}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[#4A6158]">Academic &amp; Work</dt>
            <dd className="break-words font-semibold text-[#1C4425]">
              {form.academic_level
                ? ACADEMIC_LEVEL_LABELS[form.academic_level] ?? form.academic_level
                : "—"}{" "}
              · {form.occupation || "—"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[#4A6158]">Skills Selected</dt>
            <dd className="break-words font-semibold text-[#1C4425]">
              {selectedSkillNames.length > 0
                ? selectedSkillNames.join(", ")
                : "None selected"}
            </dd>
          </div>
        </dl>
      </div>

      {/* NDPA Consent */}
      <div className="space-y-2">
        <label
          htmlFor="reg-ndpa-consent"
          className="flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border border-[#1C4425]/25 bg-[#E5F0D5]/60 p-4 text-sm text-[#1C4425]"
        >
          <input
            id="reg-ndpa-consent"
            type="checkbox"
            checked={form.ndpa_consent}
            onChange={(e) => updateField("ndpa_consent", e.target.checked)}
            enterKeyHint="done"
            className="mt-0.5 size-5 shrink-0 accent-[#D64215]"
          />
          <span className="leading-relaxed">
            I confirm that my details are accurate and I consent to TPYA
            processing my personal and Trademore Estate residency information in
            accordance with the{" "}
            <Link
              href="/privacy"
              className="font-semibold text-[#D64215] underline"
            >
              NDPA Privacy Notice
            </Link>
            . <span className="text-[#b42318]">*</span>
          </span>
        </label>
        {errors.ndpa_consent && (
          <p role="alert" className="text-sm font-medium text-[#b42318]">
            {errors.ndpa_consent}
          </p>
        )}
      </div>
    </div>
  );
}
