"use client";

import * as React from "react";
import { useActionState } from "react";
import { Save } from "@/components/icons";
import { updateProfileAction } from "@/app/member/profile/actions";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Select,
  Textarea,
  ToastBanner,
} from "@/components/ui";

import {
  ACADEMIC_LEVEL_OPTIONS,
  COMMITTEE_OPTIONS,
  EMPLOYMENT_OPTIONS,
  GENDER_OPTIONS,
  INTEREST_OPTIONS,
  NIGERIAN_STATES,
} from "@/lib/profile-options";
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

export interface ProfileEditFormProps {
  profile: {
    full_name: string;
    username: string | null;
    gender: string | null;
    academic_level: string | null;
    state_of_origin: string | null;
    social_link: string | null;
    occupation: string | null;
    employment_status: string | null;
    industry: string | null;
    education_qualification: string | null;
    bio: string | null;
    interests: string[];
    committee_interests: string[];
    owns_business: boolean;
  };
  privateDetails: {
    email: string | null;
    phone: string | null;
    whatsapp_number: string | null;
    date_of_birth: string | null;
    street_name: string | null;
    house_number: string | null;
    estate_zone: string | null;
    residency_status: string | null;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
  } | null;
  skills: SkillOption[];
  streets: EstateStreetOption[];
  selectedSkillIds: string[];
}

export function ProfileEditForm({
  profile,
  privateDetails,
  skills,
  streets,
  selectedSkillIds,
}: ProfileEditFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    INITIAL_ACTION_STATE,
  );

  const customInterests = (profile.interests ?? []).filter(
    (item) => !(INTEREST_OPTIONS as readonly string[]).includes(item),
  );

  const groupedSkills = React.useMemo(() => {
    const groups = new Map<string, SkillOption[]>();
    for (const skill of skills) {
      const cat = skill.category || "General";
      const list = groups.get(cat) ?? [];
      list.push(skill);
      groups.set(cat, list);
    }
    return Array.from(groups.entries());
  }, [skills]);

  const streetOptions = React.useMemo(
    () => buildStreetSelectOptions(streets, privateDetails?.street_name),
    [streets, privateDetails?.street_name],
  );
  const defaultStreetName = matchCanonicalStreetName(
    streets,
    privateDetails?.street_name,
  );

  return (
    <form action={formAction} className="space-y-6">
      <ActionFeedback state={state} />

      {/* Public & Community Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Personal &amp; Career Details</CardTitle>
          <CardDescription>
            Information shown on your member profile and, if you opt in, the verified member directory.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="full_name"
              label="Full Name"
              required
              error={state.fieldErrors?.full_name?.[0]}
            >
              <Input
                name="full_name"
                defaultValue={profile.full_name}
                required
                autoComplete="name"
              />
            </FormField>

            <FormField
              id="username"
              label="Username"
              error={state.fieldErrors?.username?.[0]}
            >
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-muted"
                >
                  @
                </span>
                <Input
                  name="username"
                  defaultValue={profile.username ?? ""}
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="chidi.okafor"
                  className="pl-8"
                />
              </div>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="gender"
              label="Gender"
              error={state.fieldErrors?.gender?.[0]}
            >
              <Select
                name="gender"
                defaultValue={profile.gender ?? ""}
                placeholder="Select gender"
                options={GENDER_OPTIONS}
              />
            </FormField>

            <FormField
              id="state_of_origin"
              label="State of Origin (Optional)"
              error={state.fieldErrors?.state_of_origin?.[0]}
            >
              <Select
                name="state_of_origin"
                defaultValue={profile.state_of_origin ?? ""}
                placeholder="Select state (optional)"
                options={NIGERIAN_STATES.map((st) => ({
                  value: st,
                  label: st,
                }))}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="academic_level"
              label="Academic Level"
              error={state.fieldErrors?.academic_level?.[0]}
            >
              <Select
                name="academic_level"
                defaultValue={profile.academic_level ?? ""}
                placeholder="Select academic level"
                options={ACADEMIC_LEVEL_OPTIONS}
              />
            </FormField>

            <FormField
              id="education_qualification"
              label="Course / Trade Qualification"
              error={state.fieldErrors?.education_qualification?.[0]}
            >
              <Input
                name="education_qualification"
                defaultValue={profile.education_qualification ?? ""}
                placeholder="e.g., B.Sc., HND, Trade Certificate"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="occupation"
              label="Occupation / Role"
              error={state.fieldErrors?.occupation?.[0]}
            >
              <Input
                name="occupation"
                defaultValue={profile.occupation ?? ""}
                placeholder="e.g., Software Developer, Fashion Designer"
              />
            </FormField>

            <FormField
              id="employment_status"
              label="Employment Status"
              error={state.fieldErrors?.employment_status?.[0]}
            >
              <Select
                name="employment_status"
                defaultValue={profile.employment_status ?? ""}
                options={EMPLOYMENT_OPTIONS}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="industry"
              label="Industry / Sector"
              error={state.fieldErrors?.industry?.[0]}
            >
              <Input
                name="industry"
                defaultValue={profile.industry ?? ""}
                placeholder="e.g., Technology, Finance, Creative"
              />
            </FormField>

            <FormField
              id="social_link"
              label="Portfolio / Social Link (Optional)"
              error={state.fieldErrors?.social_link?.[0]}
            >
              <Input
                name="social_link"
                type="url"
                defaultValue={profile.social_link ?? ""}
                placeholder="https://instagram.com/you or LinkedIn"
              />
            </FormField>
          </div>

          <FormField
            id="bio"
            label="Short Bio"
            hint="Briefly introduce yourself and how you'd like to collaborate with fellow Trademore youth (max 600 chars)."
            error={state.fieldErrors?.bio?.[0]}
          >
            <Textarea
              name="bio"
              defaultValue={profile.bio ?? ""}
              maxLength={600}
              rows={4}
            />
          </FormField>

          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm font-medium text-ink">
            <input
              type="checkbox"
              name="owns_business"
              defaultChecked={profile.owns_business}
              className="mt-0.5 size-4 shrink-0 accent-forest"
            />
            <span className="min-w-0">I run or own a business / service within or around Trademore Estate</span>
          </label>
        </CardContent>
      </Card>

      {/* Skills & Interests */}
      <Card>
        <CardHeader>
          <CardTitle>Skills &amp; Community Interests</CardTitle>
          <CardDescription>
            Select skills you bring to the community and committees you may wish to support.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {groupedSkills.length > 0 && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-ink">
                Skills
              </legend>
              <div className="space-y-4">
                {groupedSkills.map(([category, list]) => (
                  <div key={category} className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      {category}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {list.map((skill) => (
                        <label
                          key={skill.id}
                          className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink hover:bg-soft/50"
                        >
                          <input
                            type="checkbox"
                            name="skill_ids"
                            value={skill.id}
                            defaultChecked={selectedSkillIds.includes(skill.id)}
                            className="size-4 shrink-0 accent-forest"
                          />
                          <span>{skill.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-ink">
              Areas of Interest
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {INTEREST_OPTIONS.map((option) => (
                <label
                  key={option}
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink hover:bg-soft/50"
                >
                  <input
                    type="checkbox"
                    name="interests"
                    value={option}
                    defaultChecked={(profile.interests ?? []).includes(option)}
                    className="size-4 shrink-0 accent-forest"
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
            <FormField
              id="interests_custom"
              label="Other Interests (comma-separated)"
              className="pt-1"
            >
              <Input
                name="interests_custom"
                defaultValue={customInterests.join(", ")}
                placeholder="e.g., Photography, Civic Advocacy"
              />
            </FormField>
          </fieldset>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-ink">
              Committee Interests
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {COMMITTEE_OPTIONS.map((option) => (
                <label
                  key={option}
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink hover:bg-soft/50"
                >
                  <input
                    type="checkbox"
                    name="committee_interests"
                    value={option}
                    defaultChecked={(profile.committee_interests ?? []).includes(
                      option,
                    )}
                    className="size-4 shrink-0 accent-forest"
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </CardContent>
      </Card>

      {/* Private Residency & Contact Details */}
      <Card>
        <CardHeader>
          <CardTitle>Private Contact &amp; Estate Residency Details</CardTitle>
          <CardDescription>
            Protected under NDPA privacy controls — never exposed in the public directory.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ToastBanner
            variant="warning"
            title="Residency Verification Notice"
            message="Editing your Trademore Estate street name, house number, or residency status may affect your membership eligibility and require reverification by the Membership Secretary."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="phone"
              label="Phone Number"
              required
              error={state.fieldErrors?.phone?.[0]}
            >
              <Input
                name="phone"
                type="tel"
                inputMode="tel"
                defaultValue={privateDetails?.phone ?? ""}
                placeholder="e.g., 0803 000 0000"
                autoComplete="tel"
                required
              />
            </FormField>

            <FormField
              id="whatsapp_number"
              label="WhatsApp Number (Optional)"
              error={state.fieldErrors?.whatsapp_number?.[0]}
            >
              <Input
                name="whatsapp_number"
                type="tel"
                inputMode="tel"
                defaultValue={privateDetails?.whatsapp_number ?? ""}
                placeholder="Same or alternate WhatsApp number"
                autoComplete="tel"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="email"
              label="Email Address (Optional)"
              error={state.fieldErrors?.email?.[0]}
            >
              <Input
                name="email"
                type="email"
                defaultValue={privateDetails?.email ?? ""}
                placeholder="you@example.com (optional)"
                autoComplete="email"
                spellCheck={false}
              />
            </FormField>

            <FormField
              id="date_of_birth"
              label="Date of Birth"
              error={state.fieldErrors?.date_of_birth?.[0]}
            >
              <Input
                name="date_of_birth"
                type="date"
                defaultValue={privateDetails?.date_of_birth ?? ""}
                autoComplete="bday"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              id="street_name"
              label="Trademore Estate Street Name"
              error={state.fieldErrors?.street_name?.[0]}
            >
              <Select
                name="street_name"
                defaultValue={defaultStreetName}
                placeholder="Select your street..."
                options={streetOptions}
                hasError={Boolean(state.fieldErrors?.street_name?.[0])}
              />
            </FormField>

            <FormField
              id="house_number"
              label="House / Plot Number"
              error={state.fieldErrors?.house_number?.[0]}
            >
              <Input
                name="house_number"
                defaultValue={privateDetails?.house_number ?? ""}
                placeholder="e.g., Plot 12"
                autoComplete="address-line2"
              />
            </FormField>

            <FormField
              id="estate_zone"
              label="Estate Phase / Zone (Optional)"
              error={state.fieldErrors?.estate_zone?.[0]}
            >
              <Input
                name="estate_zone"
                defaultValue={privateDetails?.estate_zone ?? ""}
                placeholder="e.g., Phase 1"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="emergency_contact_name"
              label="Emergency Contact Name (Optional)"
              error={state.fieldErrors?.emergency_contact_name?.[0]}
            >
              <Input
                name="emergency_contact_name"
                defaultValue={privateDetails?.emergency_contact_name ?? ""}
                placeholder="Next of kin / parent"
              />
            </FormField>

            <FormField
              id="emergency_contact_phone"
              label="Emergency Contact Phone (Optional)"
              error={state.fieldErrors?.emergency_contact_phone?.[0]}
            >
              <Input
                name="emergency_contact_phone"
                type="tel"
                inputMode="tel"
                defaultValue={privateDetails?.emergency_contact_phone ?? ""}
                placeholder="e.g., 0805 000 0000"
              />
            </FormField>
          </div>

          <FormField
            id="residency_status"
            label="Residency Status"
            error={state.fieldErrors?.residency_status?.[0]}
          >
            <Select
              name="residency_status"
              defaultValue={privateDetails?.residency_status ?? ""}
              placeholder="Select residency status"
              options={[
                { value: "resident_tenant", label: "Resident Tenant" },
                {
                  value: "resident_homeowner_family",
                  label: "Resident Homeowner / Family Member",
                },
                { value: "estate_worker", label: "Estate Worker / Staff" },
                { value: "other", label: "Other" },
              ]}
            />
          </FormField>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button type="submit" loading={isPending} size="lg" className="w-full sm:w-auto">
          <Save className="size-4 shrink-0" aria-hidden="true" />
          <span>Save Profile Changes</span>
        </Button>
      </div>
    </form>
  );
}
