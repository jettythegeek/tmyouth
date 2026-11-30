"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/components/member/actionTypes";

const clarificationResponseSchema = z.object({
  application_id: z.string().uuid("Invalid application ID."),
  response_note: z
    .string()
    .trim()
    .min(10, "Please provide a clear response (at least 10 characters).")
    .max(2000),
  street_name: z.string().trim().max(120).optional().or(z.literal("")),
  house_number: z.string().trim().max(40).optional().or(z.literal("")),
  phone: z.string().trim().max(24).optional().or(z.literal("")),
});

export async function submitClarificationResponseAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/membership");
  const supabase = await createClient();

  const parsed = clarificationResponseSchema.safeParse({
    application_id: formData.get("application_id") ?? "",
    response_note: formData.get("response_note") ?? "",
    street_name: formData.get("street_name") ?? "",
    house_number: formData.get("house_number") ?? "",
    phone: formData.get("phone") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review your clarification response.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { application_id, response_note, street_name, house_number, phone } =
    parsed.data;

  const { data: app, error: fetchError } = await supabase
    .from("membership_applications")
    .select("id, user_id, status, submitted_snapshot")
    .eq("id", application_id)
    .eq("user_id", ctx.user.id)
    .maybeSingle();

  if (fetchError || !app) {
    return {
      status: "error",
      message: "Membership application not found.",
    };
  }

  if (app.status !== "clarification_requested") {
    return {
      status: "error",
      message: "This application is not currently awaiting clarification.",
    };
  }

  const prevSnapshot =
    app.submitted_snapshot &&
    typeof app.submitted_snapshot === "object" &&
    !Array.isArray(app.submitted_snapshot)
      ? (app.submitted_snapshot as Record<string, unknown>)
      : {};

  const nextSnapshot = {
    ...prevSnapshot,
    clarification_response: response_note,
    clarification_responded_at: new Date().toISOString(),
    ...(street_name ? { street_name } : {}),
    ...(house_number ? { house_number } : {}),
    ...(phone ? { phone } : {}),
  };

  // Update application back to submitted
  const { error: appUpdateError } = await supabase
    .from("membership_applications")
    .update({
      status: "submitted",
      submitted_snapshot: nextSnapshot,
      submitted_at: new Date().toISOString(),
    })
    .eq("id", application_id)
    .eq("user_id", ctx.user.id);

  if (appUpdateError) {
    return {
      status: "error",
      message: `Unable to submit clarification: ${appUpdateError.message}`,
    };
  }

  // Update optional residency/contact updates if provided
  if (street_name || house_number || phone) {
    await supabase
      .from("member_private_details")
      .upsert(
        {
          user_id: ctx.user.id,
          ...(street_name ? { street_name } : {}),
          ...(house_number ? { house_number } : {}),
          ...(phone ? { phone } : {}),
        },
        { onConflict: "user_id" },
      );
  }

  // Transition member_profiles back to pending_review (permitted by guard trigger)
  const { error: profileError } = await supabase
    .from("member_profiles")
    .update({ membership_status: "pending_review" })
    .eq("id", ctx.user.id);

  if (profileError) {
    return {
      status: "error",
      message: `Application updated, but status sync failed: ${profileError.message}`,
    };
  }

  revalidatePath("/member/membership");
  revalidatePath("/member/dashboard");

  return {
    status: "success",
    message:
      "Your clarification response has been submitted. Your application is back under review.",
  };
}
