"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { generateWelfareReference } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { welfareCaseSchema } from "@/lib/validators";
import type { ActionState } from "@/components/member/actionTypes";

export async function submitWelfareCaseAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/welfare");
  if (!isFeatureEnabled(ctx.featureFlags, "welfare_cases")) {
    return {
      status: "error",
      message: "Welfare support module is currently disabled.",
    };
  }

  const parsed = welfareCaseSchema.safeParse({
    subject: formData.get("subject") ?? "",
    summary: formData.get("summary") ?? "",
    urgency: formData.get("urgency") ?? "normal",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted welfare request fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const reference = generateWelfareReference();

  const { error } = await supabase.from("welfare_cases").insert({
    reporter_id: ctx.user.id,
    reference_number: reference,
    subject: parsed.data.subject,
    summary: parsed.data.summary,
    urgency: parsed.data.urgency,
    status: "open",
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to submit welfare request: ${error.message}`,
    };
  }

  revalidatePath("/member/welfare");
  return {
    status: "success",
    message: `Confidential welfare request submitted. Reference: ${reference}.`,
  };
}

const noteSchema = z.object({
  case_id: z.string().uuid(),
  note: z.string().trim().min(3, "Note cannot be empty.").max(2000),
});

export async function addWelfareFollowUpNoteAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/welfare");
  if (!isFeatureEnabled(ctx.featureFlags, "welfare_cases")) {
    return {
      status: "error",
      message: "Welfare support module is currently disabled.",
    };
  }

  const parsed = noteSchema.safeParse({
    case_id: formData.get("case_id") ?? "",
    note: formData.get("note") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please enter a valid follow-up note.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("welfare_case_notes").insert({
    case_id: parsed.data.case_id,
    author_id: ctx.user.id,
    is_private_officer_note: false,
    note: parsed.data.note,
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to post note: ${error.message}`,
    };
  }

  revalidatePath("/member/welfare");
  return {
    status: "success",
    message: "Your follow-up note has been added.",
  };
}
