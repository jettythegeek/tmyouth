"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/format";
import { opportunitySubmissionSchema } from "@/lib/validators";
import type { ActionState } from "@/components/member/actionTypes";

export async function toggleSaveOpportunityAction(
  opportunityId: string,
  currentlySaved: boolean,
): Promise<{ ok: boolean; saved: boolean; message?: string }> {
  const ctx = await requireAuth("/member/opportunities");
  const supabase = await createClient();

  if (currentlySaved) {
    const { error } = await supabase
      .from("saved_opportunities")
      .delete()
      .eq("user_id", ctx.user.id)
      .eq("opportunity_id", opportunityId);

    if (error) {
      return { ok: false, saved: true, message: error.message };
    }
  } else {
    const { error } = await supabase
      .from("saved_opportunities")
      .insert({ user_id: ctx.user.id, opportunity_id: opportunityId });

    if (error) {
      return { ok: false, saved: false, message: error.message };
    }
  }

  revalidatePath("/member/opportunities");
  revalidatePath("/member/saved-opportunities");
  revalidatePath("/member/dashboard");

  return { ok: true, saved: !currentlySaved };
}

export async function submitOpportunityAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/opportunities");
  const supabase = await createClient();

  if (
    !ctx.isVerifiedMember &&
    !ctx.permissions.includes("opportunities.moderate")
  ) {
    return {
      status: "error",
      message:
        "Only verified TPYA members can submit opportunities for moderation.",
    };
  }

  const parsed = opportunitySubmissionSchema.safeParse({
    title: formData.get("title") ?? "",
    organisation: formData.get("organisation") ?? "",
    category: formData.get("category") ?? "",
    description: formData.get("description") ?? "",
    eligibility: formData.get("eligibility") ?? "",
    location: formData.get("location") ?? "",
    work_mode: formData.get("work_mode") ?? "onsite",
    deadline: formData.get("deadline") ?? "",
    application_url: formData.get("application_url") ?? "",
    source_name: formData.get("source_name") ?? "",
    source_url: formData.get("source_url") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted opportunity fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;
  const baseSlug = slugify(data.title) || "opportunity";
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  const { error } = await supabase.from("opportunities").insert({
    title: data.title,
    slug,
    organisation: data.organisation,
    category: data.category,
    description: data.description,
    eligibility: data.eligibility || null,
    location: data.location || null,
    work_mode: data.work_mode,
    deadline: data.deadline || null,
    application_url: data.application_url || null,
    source_name: data.source_name,
    source_url: data.source_url || null,
    status: "pending_review",
    submitted_by: ctx.user.id,
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to submit opportunity: ${error.message}`,
    };
  }

  revalidatePath("/member/opportunities");
  return {
    status: "success",
    message:
      "Opportunity submitted! It is now pending review by TPYA moderators.",
  };
}
