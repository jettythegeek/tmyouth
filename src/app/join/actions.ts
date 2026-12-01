"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentMemberContext } from "@/lib/auth";
import {
  getRealEmail,
  normalizePhoneNumber,
  normalizeUsername,
} from "@/lib/format";
import { callAuthPhoneOnboarding } from "@/lib/supabase/edge-auth";
import { createClient } from "@/lib/supabase/server";
import {
  membershipApplicationSchema,
  multiStepRegistrationSchema,
  signupSchema,
} from "@/lib/validators";
import type { Json } from "@/types/database";

export interface SignUpActionState {
  error?: string;
  needsEmailConfirmation?: boolean;
  email?: string;
  fieldErrors?: Partial<Record<"full_name" | "email" | "password", string>>;
}

export interface ApplicationPayload {
  full_name: string;
  username: string;
  phone: string;
  whatsapp_same_as_phone: boolean;
  whatsapp_number: string;
  email: string;
  date_of_birth: string;
  gender: "" | "male" | "female" | "prefer_not_to_say";
  state_of_origin: string;
  street_name: string;
  house_number: string;
  estate_zone: string;
  residency_status:
    | "resident_tenant"
    | "resident_homeowner_family"
    | "estate_worker"
    | "other";
  emergency_contact_name: string;
  emergency_contact_phone: string;
  academic_level:
    | ""
    | "secondary_ssce"
    | "undergraduate"
    | "ond_nce"
    | "hnd"
    | "bachelors"
    | "postgraduate"
    | "vocational_trade"
    | "other";
  occupation: string;
  employment_status:
    | ""
    | "employed"
    | "self_employed"
    | "student"
    | "nysc_intern"
    | "seeking_opportunities"
    | "other";
  industry: string;
  education_qualification: string;
  social_link: string;
  bio: string;
  skills: string[];
  interests: string[];
  committee_interests: string[];
  owns_business: boolean;
  directory_opt_in: boolean;
  ndpa_consent: boolean;
}

export interface RegistrationPayload extends ApplicationPayload {
  password: string;
}

export interface ApplicationActionResult {
  success: boolean;
  userId?: string;
  membershipNumber?: string;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveSiteUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  if (host) {
    return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

function normalizeSocialUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function formatUniqueConstraintError(errMessage: string): string {
  const lower = errMessage.toLowerCase();
  if (lower.includes("username")) {
    return "That username is already taken. Please choose another.";
  }
  if (lower.includes("phone")) {
    return "This phone number is already linked to another account.";
  }
  return errMessage;
}

async function syncMemberSkills(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  skillIds: string[],
) {
  const cleanIds = Array.from(
    new Set(skillIds.filter((id) => UUID_REGEX.test(id))),
  );

  await supabase.from("member_skills").delete().eq("user_id", userId);

  if (cleanIds.length > 0) {
    await supabase.from("member_skills").insert(
      cleanIds.map((skillId) => ({
        user_id: userId,
        skill_id: skillId,
      })),
    );
  }
}

export async function checkUsernameAvailabilityAction(
  username: string,
): Promise<{ available: boolean; reason?: string }> {
  const clean = normalizeUsername(username);
  if (!clean) {
    return { available: false, reason: "Enter a username first." };
  }

  const res = await callAuthPhoneOnboarding<{
    available?: boolean;
    reason?: string;
  }>({
    action: "check_username",
    username: clean,
  });

  if (!res.ok) {
    return {
      available: true,
      reason: res.data.error,
    };
  }

  return {
    available: Boolean(res.data.available),
    reason: res.data.reason,
  };
}

export async function signUpAccountAction(
  _prevState: SignUpActionState,
  formData: FormData,
): Promise<SignUpActionState> {
  const raw = {
    full_name: String(formData.get("full_name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: SignUpActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        (key === "full_name" || key === "email" || key === "password") &&
        !fieldErrors[key]
      ) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Please check the highlighted fields.",
      fieldErrors,
    };
  }

  const cleanEmail = getRealEmail(parsed.data.email);
  if (!cleanEmail) {
    return {
      error: "Please use the 4-step registration form to sign up with your phone number.",
    };
  }

  const [supabase, siteUrl] = await Promise.all([
    createClient(),
    resolveSiteUrl(),
  ]);

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.full_name,
        phone: normalizePhoneNumber(parsed.data.phone) ?? parsed.data.phone,
      },
      emailRedirectTo: `${siteUrl}/auth/confirm?next=${encodeURIComponent("/join")}`,
    },
  });

  if (error) {
    return {
      error:
        error.message ||
        "Could not create account. If you already registered, please sign in instead.",
    };
  }

  if (data.session) {
    revalidatePath("/join");
    redirect("/join");
  }

  return {
    needsEmailConfirmation: true,
    email: cleanEmail,
  };
}

/**
 * Full 4-step registration: validates all fields, provisions user via Edge Function
 * (phone compulsory, email optional), establishes SSR session, and writes profile,
 * private details, skills, and submitted application atomically.
 */
export async function registerAndSubmitApplicationAction(
  payload: RegistrationPayload,
): Promise<ApplicationActionResult> {
  const parsed = multiStepRegistrationSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !(key in fieldErrors)) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please complete all required registration fields.",
      fieldErrors,
    };
  }

  const data = parsed.data;
  const cleanUsername = normalizeUsername(data.username);
  const normalizedPhone = normalizePhoneNumber(data.phone) ?? data.phone.trim();
  const cleanEmail = getRealEmail(data.email);
  const effectiveWhatsapp = data.whatsapp_same_as_phone
    ? normalizedPhone
    : normalizePhoneNumber(data.whatsapp_number ?? "") ??
      (data.whatsapp_number?.trim() || null);
  const cleanSocial = normalizeSocialUrl(data.social_link ?? "");

  const edgeRes = await callAuthPhoneOnboarding<{
    user_id?: string;
    access_token?: string;
    refresh_token?: string;
  }>({
    action: "register",
    full_name: data.full_name,
    username: cleanUsername,
    phone: normalizedPhone,
    email: cleanEmail ?? "",
    password: data.password,
  });

  if (
    !edgeRes.ok ||
    !edgeRes.data.user_id ||
    !edgeRes.data.access_token ||
    !edgeRes.data.refresh_token
  ) {
    return {
      success: false,
      error:
        edgeRes.data.error ??
        "Could not create your account. Please review your details and try again.",
      fieldErrors: edgeRes.data.fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error: sessionError } = await supabase.auth.setSession({
    access_token: edgeRes.data.access_token,
    refresh_token: edgeRes.data.refresh_token,
  });

  if (sessionError) {
    return {
      success: false,
      error:
        "Your account was created, but signing in automatically failed. Please sign in on the Login page to complete your application.",
    };
  }

  const userId = edgeRes.data.user_id;
  const nowIso = new Date().toISOString();

  const { error: profileError } = await supabase.from("member_profiles").upsert(
    {
      id: userId,
      full_name: data.full_name,
      username: cleanUsername,
      gender: data.gender,
      academic_level: data.academic_level,
      state_of_origin: data.state_of_origin?.trim() || null,
      social_link: cleanSocial,
      membership_status: "applicant",
      occupation: data.occupation.trim(),
      employment_status: data.employment_status || null,
      industry: data.industry?.trim() || null,
      education_qualification: data.education_qualification?.trim() || null,
      bio: data.bio?.trim() || null,
      interests: data.interests,
      committee_interests: data.committee_interests,
      owns_business: data.owns_business,
      directory_opt_in: data.directory_opt_in,
    },
    { onConflict: "id" },
  );

  if (profileError) {
    return {
      success: false,
      error: formatUniqueConstraintError(profileError.message),
    };
  }

  const normalizedEmergencyPhone = data.emergency_contact_phone?.trim()
    ? normalizePhoneNumber(data.emergency_contact_phone) ??
      data.emergency_contact_phone.trim()
    : null;

  const { error: privateError } = await supabase
    .from("member_private_details")
    .upsert(
      {
        user_id: userId,
        email: cleanEmail,
        phone: normalizedPhone,
        phone_normalized: normalizedPhone,
        whatsapp_number: effectiveWhatsapp,
        date_of_birth: data.date_of_birth,
        street_name: data.street_name.trim(),
        house_number: data.house_number.trim(),
        estate_zone: data.estate_zone?.trim() || null,
        residency_status: data.residency_status,
        emergency_contact_name: data.emergency_contact_name?.trim() || null,
        emergency_contact_phone: normalizedEmergencyPhone,
        ndpa_consent_at: nowIso,
        ndpa_consent_version: "2026-v1",
      },
      { onConflict: "user_id" },
    );

  if (privateError) {
    return {
      success: false,
      error: formatUniqueConstraintError(privateError.message),
    };
  }

  await syncMemberSkills(supabase, userId, data.skills);

  const snapshot: Json = {
    full_name: data.full_name,
    username: cleanUsername,
    phone: normalizedPhone,
    whatsapp_number: effectiveWhatsapp ?? "",
    email: cleanEmail ?? "",
    date_of_birth: data.date_of_birth,
    gender: data.gender,
    state_of_origin: data.state_of_origin ?? "",
    street_name: data.street_name,
    house_number: data.house_number,
    estate_zone: data.estate_zone ?? "",
    residency_status: data.residency_status,
    emergency_contact_name: data.emergency_contact_name ?? "",
    emergency_contact_phone: normalizedEmergencyPhone ?? "",
    academic_level: data.academic_level,
    occupation: data.occupation,
    employment_status: data.employment_status ?? "",
    industry: data.industry ?? "",
    education_qualification: data.education_qualification ?? "",
    social_link: cleanSocial ?? "",
    bio: data.bio ?? "",
    skills: data.skills,
    interests: data.interests,
    committee_interests: data.committee_interests,
    owns_business: data.owns_business,
    directory_opt_in: data.directory_opt_in,
    ndpa_consent: true,
    ndpa_consent_at: nowIso,
  };

  const { error: appError } = await supabase
    .from("membership_applications")
    .insert({
      user_id: userId,
      status: "submitted",
      submitted_at: nowIso,
      submitted_snapshot: snapshot,
    });

  if (appError) {
    return {
      success: false,
      error: "Account saved, but finalizing your membership registration failed.",
    };
  }

  const { data: activationData, error: activationError } = await supabase.rpc(
    "complete_automatic_membership",
  );

  if (activationError) {
    return {
      success: false,
      error:
        activationError.message ||
        "Account saved, but activating your digital membership card failed. Please open Membership & Card to activate.",
    };
  }

  const activated = (activationData ?? {}) as { membership_number?: string };

  revalidatePath("/join");
  revalidatePath("/directory");
  revalidatePath("/member/directory");
  revalidatePath("/member/dashboard");
  revalidatePath("/member/membership");
  revalidatePath("/admin/members");
  revalidatePath("/admin/applications");
  revalidatePath("/admin/overview");

  return {
    success: true,
    userId,
    membershipNumber: activated.membership_number,
    message: activated.membership_number
      ? `Welcome to TPYA! Your membership (${activated.membership_number}) is now active.`
      : "Welcome to TPYA! Your membership is now active.",
  };
}

export async function saveMembershipDraftAction(
  payload: ApplicationPayload,
): Promise<ApplicationActionResult> {
  const ctx = await getCurrentMemberContext();
  if (!ctx) {
    return {
      success: false,
      error: "Your session has expired. Please sign in again.",
    };
  }

  const currentStatus = ctx.profile?.membership_status ?? "visitor";
  if (
    !["visitor", "applicant", "clarification_requested"].includes(currentStatus)
  ) {
    return {
      success: false,
      error: "Your membership record cannot be edited as a draft right now.",
    };
  }

  const supabase = await createClient();
  const nextProfileStatus =
    currentStatus === "visitor" ? "applicant" : currentStatus;
  const cleanUsername = payload.username.trim()
    ? normalizeUsername(payload.username)
    : null;
  const normalizedPhone = payload.phone.trim()
    ? normalizePhoneNumber(payload.phone) ?? payload.phone.trim()
    : null;
  const effectiveWhatsapp = payload.whatsapp_same_as_phone
    ? normalizedPhone
    : payload.whatsapp_number.trim()
      ? normalizePhoneNumber(payload.whatsapp_number) ??
        payload.whatsapp_number.trim()
      : null;
  const cleanEmail =
    getRealEmail(payload.email) ?? getRealEmail(ctx.user.email) ?? null;

  const { error: profileError } = await supabase
    .from("member_profiles")
    .upsert({
      id: ctx.user.id,
      full_name: payload.full_name.trim(),
      username: cleanUsername,
      gender: payload.gender || null,
      academic_level: payload.academic_level || null,
      state_of_origin: payload.state_of_origin.trim() || null,
      social_link: normalizeSocialUrl(payload.social_link),
      membership_status: nextProfileStatus,
      occupation: payload.occupation.trim() || null,
      employment_status: payload.employment_status || null,
      industry: payload.industry.trim() || null,
      education_qualification: payload.education_qualification.trim() || null,
      bio: payload.bio.trim() || null,
      interests: payload.interests,
      committee_interests: payload.committee_interests,
      owns_business: payload.owns_business,
      directory_opt_in: payload.directory_opt_in,
    });

  if (profileError) {
    return {
      success: false,
      error: formatUniqueConstraintError(profileError.message),
    };
  }

  const { error: privateError } = await supabase
    .from("member_private_details")
    .upsert({
      user_id: ctx.user.id,
      email: cleanEmail,
      phone: normalizedPhone,
      phone_normalized: normalizedPhone,
      whatsapp_number: effectiveWhatsapp,
      date_of_birth: payload.date_of_birth.trim() || null,
      street_name: payload.street_name.trim() || null,
      house_number: payload.house_number.trim() || null,
      estate_zone: payload.estate_zone.trim() || null,
      residency_status: payload.residency_status,
      emergency_contact_name: payload.emergency_contact_name.trim() || null,
      emergency_contact_phone: payload.emergency_contact_phone.trim()
        ? normalizePhoneNumber(payload.emergency_contact_phone) ??
          payload.emergency_contact_phone.trim()
        : null,
    });

  if (privateError) {
    return {
      success: false,
      error: formatUniqueConstraintError(privateError.message),
    };
  }

  await syncMemberSkills(supabase, ctx.user.id, payload.skills);

  const snapshot: Json = {
    full_name: payload.full_name.trim(),
    username: cleanUsername ?? "",
    phone: normalizedPhone ?? "",
    whatsapp_number: effectiveWhatsapp ?? "",
    email: cleanEmail ?? "",
    date_of_birth: payload.date_of_birth.trim(),
    gender: payload.gender,
    state_of_origin: payload.state_of_origin.trim(),
    street_name: payload.street_name.trim(),
    house_number: payload.house_number.trim(),
    estate_zone: payload.estate_zone.trim(),
    residency_status: payload.residency_status,
    emergency_contact_name: payload.emergency_contact_name.trim(),
    emergency_contact_phone: payload.emergency_contact_phone.trim(),
    academic_level: payload.academic_level,
    occupation: payload.occupation.trim(),
    employment_status: payload.employment_status,
    industry: payload.industry.trim(),
    education_qualification: payload.education_qualification.trim(),
    social_link: payload.social_link.trim(),
    bio: payload.bio.trim(),
    skills: payload.skills,
    interests: payload.interests,
    committee_interests: payload.committee_interests,
    owns_business: payload.owns_business,
    directory_opt_in: payload.directory_opt_in,
  };

  const { data: existingApp } = await supabase
    .from("membership_applications")
    .select("id, status")
    .eq("user_id", ctx.user.id)
    .in("status", ["draft", "clarification_requested"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingApp) {
    const { error: appError } = await supabase
      .from("membership_applications")
      .update({
        status: "draft",
        submitted_snapshot: snapshot,
      })
      .eq("id", existingApp.id);

    if (appError) {
      return {
        success: false,
        error: "Unable to update application draft.",
      };
    }
  } else {
    const { error: appError } = await supabase
      .from("membership_applications")
      .insert({
        user_id: ctx.user.id,
        status: "draft",
        submitted_snapshot: snapshot,
      });

    if (appError) {
      return {
        success: false,
        error: "Unable to create application draft.",
      };
    }
  }

  revalidatePath("/join");
  return {
    success: true,
    message: "Draft saved. You can resume anytime.",
  };
}

export async function submitMembershipApplicationAction(
  payload: ApplicationPayload,
): Promise<ApplicationActionResult> {
  const ctx = await getCurrentMemberContext();
  if (!ctx) {
    return {
      success: false,
      error: "Your session has expired. Please sign in again.",
    };
  }

  const currentStatus = ctx.profile?.membership_status ?? "visitor";
  if (
    !["visitor", "applicant", "pending_review", "clarification_requested"].includes(
      currentStatus,
    )
  ) {
    return {
      success: false,
      error:
        "An active membership record already exists for your account.",
    };
  }

  const parsed = membershipApplicationSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !(key in fieldErrors)) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please complete all required application fields.",
      fieldErrors,
    };
  }

  const data = parsed.data;
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const cleanUsername = data.username?.trim()
    ? normalizeUsername(data.username)
    : ctx.profile?.username ?? null;
  const normalizedPhone =
    normalizePhoneNumber(data.phone) ?? data.phone.trim();
  const effectiveWhatsapp = payload.whatsapp_same_as_phone
    ? normalizedPhone
    : data.whatsapp_number?.trim()
      ? normalizePhoneNumber(data.whatsapp_number) ??
        data.whatsapp_number.trim()
      : null;
  const cleanEmail =
    getRealEmail(data.email) ?? getRealEmail(ctx.user.email) ?? null;

  const { error: profileError } = await supabase
    .from("member_profiles")
    .upsert({
      id: ctx.user.id,
      full_name: data.full_name,
      username: cleanUsername,
      gender: data.gender || null,
      academic_level: data.academic_level || null,
      state_of_origin: data.state_of_origin || null,
      social_link: normalizeSocialUrl(data.social_link ?? ""),
      membership_status: currentStatus === "visitor" ? "applicant" : currentStatus,
      occupation: data.occupation || null,
      employment_status: data.employment_status || null,
      industry: data.industry || null,
      education_qualification: data.education_qualification || null,
      bio: data.bio || null,
      interests: data.interests,
      committee_interests: data.committee_interests,
      owns_business: data.owns_business,
      directory_opt_in: data.directory_opt_in,
    });

  if (profileError) {
    return {
      success: false,
      error: formatUniqueConstraintError(profileError.message),
    };
  }

  const { error: privateError } = await supabase
    .from("member_private_details")
    .upsert({
      user_id: ctx.user.id,
      email: cleanEmail,
      phone: normalizedPhone,
      phone_normalized: normalizedPhone,
      whatsapp_number: effectiveWhatsapp,
      date_of_birth: data.date_of_birth || null,
      street_name: data.street_name,
      house_number: data.house_number,
      estate_zone: data.estate_zone || null,
      residency_status: data.residency_status,
      emergency_contact_name: data.emergency_contact_name || null,
      emergency_contact_phone: data.emergency_contact_phone?.trim()
        ? normalizePhoneNumber(data.emergency_contact_phone) ??
          data.emergency_contact_phone.trim()
        : null,
      ndpa_consent_at: nowIso,
      ndpa_consent_version: "2026-v1",
    });

  if (privateError) {
    return {
      success: false,
      error: formatUniqueConstraintError(privateError.message),
    };
  }

  await syncMemberSkills(supabase, ctx.user.id, data.skills);

  const snapshot: Json = {
    full_name: data.full_name,
    username: cleanUsername ?? "",
    phone: normalizedPhone,
    whatsapp_number: effectiveWhatsapp ?? "",
    email: cleanEmail ?? "",
    date_of_birth: data.date_of_birth ?? "",
    gender: data.gender ?? "",
    state_of_origin: data.state_of_origin ?? "",
    street_name: data.street_name,
    house_number: data.house_number,
    estate_zone: data.estate_zone ?? "",
    residency_status: data.residency_status,
    emergency_contact_name: data.emergency_contact_name ?? "",
    emergency_contact_phone: data.emergency_contact_phone ?? "",
    academic_level: data.academic_level ?? "",
    occupation: data.occupation ?? "",
    employment_status: data.employment_status ?? "",
    industry: data.industry ?? "",
    education_qualification: data.education_qualification ?? "",
    social_link: data.social_link ?? "",
    bio: data.bio ?? "",
    skills: data.skills,
    interests: data.interests,
    committee_interests: data.committee_interests,
    owns_business: data.owns_business,
    directory_opt_in: data.directory_opt_in,
    ndpa_consent: true,
    ndpa_consent_at: nowIso,
  };

  const { data: existingApp } = await supabase
    .from("membership_applications")
    .select("id, status")
    .eq("user_id", ctx.user.id)
    .in("status", ["draft", "clarification_requested"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingApp) {
    const { error: appError } = await supabase
      .from("membership_applications")
      .update({
        status: "submitted",
        submitted_at: nowIso,
        submitted_snapshot: snapshot,
      })
      .eq("id", existingApp.id);

    if (appError) {
      return {
        success: false,
        error: "Could not finalize application submission. Please try again.",
      };
    }
  } else {
    const { error: appError } = await supabase
      .from("membership_applications")
      .insert({
        user_id: ctx.user.id,
        status: "submitted",
        submitted_at: nowIso,
        submitted_snapshot: snapshot,
      });

    if (appError) {
      return {
        success: false,
        error: "Could not submit your membership application. Please try again.",
      };
    }
  }

  const { data: activationData, error: activationError } = await supabase.rpc(
    "complete_automatic_membership",
  );

  if (activationError) {
    return {
      success: false,
      error:
        activationError.message ||
        "Profile saved, but automatic membership activation failed. Please try again.",
    };
  }

  const activated = (activationData ?? {}) as { membership_number?: string };

  revalidatePath("/join");
  revalidatePath("/directory");
  revalidatePath("/member/directory");
  revalidatePath("/member/dashboard");
  revalidatePath("/member/membership");
  revalidatePath("/admin/members");
  revalidatePath("/admin/applications");
  revalidatePath("/admin/overview");

  return {
    success: true,
    userId: ctx.user.id,
    membershipNumber: activated.membership_number,
    message: activated.membership_number
      ? `Membership activated! Your TPYA ID is ${activated.membership_number}.`
      : "Membership activated! Your Digital ID Card is ready.",
  };
}

export async function activatePendingMembershipAction() {
  const ctx = await getCurrentMemberContext();
  if (!ctx) {
    redirect("/login?next=/member/membership");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_automatic_membership");

  revalidatePath("/join");
  revalidatePath("/directory");
  revalidatePath("/member/directory");
  revalidatePath("/member/dashboard");
  revalidatePath("/member/membership");
  revalidatePath("/admin/members");
  revalidatePath("/admin/applications");
  revalidatePath("/admin/overview");

  if (error) {
    redirect(
      `/member/membership?error=${encodeURIComponent(error.message)}`,
    );
  }
  redirect("/member/membership");
}
