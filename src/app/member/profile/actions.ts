"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import {
  getRealEmail,
  normalizePhoneNumber,
  normalizeUsername,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { memberProfileUpdateSchema } from "@/lib/validators";
import type { ActionState } from "@/components/member/actionTypes";

export async function updateAvatarAction(avatarUrl: string, objectPath: string) {
  const ctx = await requireAuth("/member/profile");
  const supabase = await createClient();

  if (!avatarUrl.startsWith("http")) {
    return { status: "error" as const, message: "Invalid avatar URL." };
  }

  const [{ error: profileError }, { error: mediaError }] = await Promise.all([
    supabase
      .from("member_profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", ctx.user.id),
    supabase.from("media_assets").insert({
      bucket: "public-media",
      object_path: objectPath,
      uploaded_by: ctx.user.id,
      alt_text: `${ctx.profile?.full_name || "Member"} profile photo`,
      is_official: false,
    }),
  ]);

  if (profileError) {
    return { status: "error" as const, message: profileError.message };
  }
  if (mediaError) {
    console.warn("media_assets insert warning:", mediaError.message);
  }

  revalidatePath("/member/profile");
  revalidatePath("/member/dashboard");
  revalidatePath("/member/membership");
  return { status: "success" as const, message: "Profile photo updated." };
}

function parseListInput(
  raw: FormDataEntryValue | null,
  multiValues: FormDataEntryValue[],
): string[] {
  const fromMulti = multiValues
    .map((v) => String(v).trim())
    .filter(Boolean);
  const fromCsv =
    typeof raw === "string"
      ? raw
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [];
  return Array.from(new Set([...fromMulti, ...fromCsv])).slice(0, 20);
}

function normalizeSocialUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export async function updateProfileAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/profile");
  const supabase = await createClient();

  const interests = parseListInput(
    formData.get("interests_custom"),
    formData.getAll("interests"),
  );
  const committeeInterests = parseListInput(
    null,
    formData.getAll("committee_interests"),
  );
  const selectedSkillIds = formData
    .getAll("skill_ids")
    .map((id) => String(id).trim())
    .filter(Boolean);

  const parsed = memberProfileUpdateSchema.safeParse({
    full_name: formData.get("full_name") ?? "",
    username: formData.get("username") ?? "",
    gender: formData.get("gender") ?? "",
    date_of_birth: formData.get("date_of_birth") ?? "",
    academic_level: formData.get("academic_level") ?? "",
    state_of_origin: formData.get("state_of_origin") ?? "",
    social_link: formData.get("social_link") ?? "",
    occupation: formData.get("occupation") ?? "",
    employment_status: formData.get("employment_status") ?? "",
    industry: formData.get("industry") ?? "",
    education_qualification: formData.get("education_qualification") ?? "",
    bio: formData.get("bio") ?? "",
    interests,
    committee_interests: committeeInterests,
    owns_business: formData.get("owns_business") === "on",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    whatsapp_number: formData.get("whatsapp_number") ?? "",
    street_name: formData.get("street_name") ?? "",
    house_number: formData.get("house_number") ?? "",
    estate_zone: formData.get("estate_zone") ?? "",
    residency_status: formData.get("residency_status") ?? "",
    emergency_contact_name: formData.get("emergency_contact_name") ?? "",
    emergency_contact_phone: formData.get("emergency_contact_phone") ?? "",
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      status: "error",
      message: "Please check the highlighted profile fields.",
      fieldErrors: flat.fieldErrors,
    };
  }

  const data = parsed.data;
  const cleanUsername = data.username?.trim()
    ? normalizeUsername(data.username)
    : null;
  const normalizedPhone =
    normalizePhoneNumber(data.phone) ?? data.phone.trim();
  const normalizedWhatsapp = data.whatsapp_number?.trim()
    ? normalizePhoneNumber(data.whatsapp_number) ?? data.whatsapp_number.trim()
    : null;
  const normalizedEmergencyPhone = data.emergency_contact_phone?.trim()
    ? normalizePhoneNumber(data.emergency_contact_phone) ??
      data.emergency_contact_phone.trim()
    : null;
  const cleanEmail =
    getRealEmail(data.email) ?? getRealEmail(ctx.user.email) ?? null;

  const { error: profileError } = await supabase
    .from("member_profiles")
    .update({
      full_name: data.full_name,
      username: cleanUsername,
      gender: data.gender || null,
      academic_level: data.academic_level || null,
      state_of_origin: data.state_of_origin || null,
      social_link: normalizeSocialUrl(data.social_link),
      occupation: data.occupation || null,
      employment_status: data.employment_status || null,
      industry: data.industry || null,
      education_qualification: data.education_qualification || null,
      bio: data.bio || null,
      interests: data.interests,
      committee_interests: data.committee_interests,
      owns_business: data.owns_business,
    })
    .eq("id", ctx.user.id);

  if (profileError) {
    const isDuplicateUsername =
      profileError.code === "23505" ||
      profileError.message.toLowerCase().includes("username");
    return {
      status: "error",
      message: isDuplicateUsername
        ? "That username is already taken by another member. Please choose a different username."
        : `Unable to update profile: ${profileError.message}`,
    };
  }

  const { error: privateError } = await supabase
    .from("member_private_details")
    .upsert(
      {
        user_id: ctx.user.id,
        email: cleanEmail,
        phone: normalizedPhone,
        phone_normalized: normalizedPhone,
        whatsapp_number: normalizedWhatsapp,
        date_of_birth: data.date_of_birth || null,
        street_name: data.street_name || null,
        house_number: data.house_number || null,
        estate_zone: data.estate_zone || null,
        residency_status: data.residency_status || null,
        emergency_contact_name: data.emergency_contact_name || null,
        emergency_contact_phone: normalizedEmergencyPhone,
      },
      { onConflict: "user_id" },
    );

  if (privateError) {
    const isDuplicatePhone =
      privateError.code === "23505" ||
      privateError.message.toLowerCase().includes("phone");
    return {
      status: "error",
      message: isDuplicatePhone
        ? "This phone number is already registered to another account."
        : `Profile saved, but residency/contact update failed: ${privateError.message}`,
    };
  }

  // Sync member_skills
  const { error: delSkillsError } = await supabase
    .from("member_skills")
    .delete()
    .eq("user_id", ctx.user.id);

  if (delSkillsError) {
    return {
      status: "error",
      message: `Profile saved, but skills sync failed: ${delSkillsError.message}`,
    };
  }

  if (selectedSkillIds.length > 0) {
    const rows = selectedSkillIds.map((skillId) => ({
      user_id: ctx.user.id,
      skill_id: skillId,
    }));
    const { error: insSkillsError } = await supabase
      .from("member_skills")
      .insert(rows);

    if (insSkillsError) {
      return {
        status: "error",
        message: `Profile saved, but adding skills failed: ${insSkillsError.message}`,
      };
    }
  }

  revalidatePath("/member/profile");
  revalidatePath("/member/dashboard");
  revalidatePath("/member/directory");
  revalidatePath("/directory");

  return {
    status: "success",
    message: "Your profile, skills, and residency details have been updated.",
  };
}
