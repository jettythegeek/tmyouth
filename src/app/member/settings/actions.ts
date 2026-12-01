"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { getRealEmail } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/components/member/actionTypes";

export async function updateDirectoryPrivacyAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/settings");
  const supabase = await createClient();

  const directoryOptIn = formData.get("directory_opt_in") === "on";
  const showEmail = formData.get("show_email_in_directory") === "on";
  const showPhone = formData.get("show_phone_in_directory") === "on";

  const { error } = await supabase
    .from("member_profiles")
    .update({
      directory_opt_in: directoryOptIn,
      show_email_in_directory: directoryOptIn ? showEmail : false,
      show_phone_in_directory: directoryOptIn ? showPhone : false,
    })
    .eq("id", ctx.user.id);

  if (error) {
    return {
      status: "error",
      message: `Unable to update privacy preferences: ${error.message}`,
    };
  }

  revalidatePath("/member/settings");
  revalidatePath("/member/directory");
  revalidatePath("/directory");
  return {
    status: "success",
    message: "Directory visibility settings saved.",
  };
}

export async function updateNotificationPreferencesAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/settings");
  const supabase = await createClient();

  const { error } = await supabase.from("notification_preferences").upsert(
    {
      user_id: ctx.user.id,
      push_enabled: formData.get("push_enabled") === "on",
      email_enabled: formData.get("email_enabled") === "on",
      sms_enabled: formData.get("sms_enabled") === "on",
      whatsapp_enabled: formData.get("whatsapp_enabled") === "on",
      in_app_announcements: formData.get("in_app_announcements") === "on",
      in_app_events: formData.get("in_app_events") === "on",
      in_app_opportunities: formData.get("in_app_opportunities") === "on",
      in_app_marketplace: formData.get("in_app_marketplace") === "on",
      in_app_messages: formData.get("in_app_messages") === "on",
    },
    { onConflict: "user_id" },
  );

  if (error) {
    return {
      status: "error",
      message: `Unable to update notification preferences: ${error.message}`,
    };
  }

  revalidatePath("/member/settings");
  return {
    status: "success",
    message: "Notification preferences saved.",
  };
}

const dataRequestSchema = z.object({
  request_type: z.enum(["access", "correction", "deletion"]),
  request_note: z
    .string()
    .trim()
    .min(10, "Please describe your NDPA data request (at least 10 characters).")
    .max(1500),
});

export async function submitDataSubjectRequestAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/settings");
  const supabase = await createClient();

  const parsed = dataRequestSchema.safeParse({
    request_type: formData.get("request_type") ?? "",
    request_note: formData.get("request_note") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review your NDPA data subject request details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const labelMap = {
    access: "DATA ACCESS",
    correction: "DATA CORRECTION",
    deletion: "DATA DELETION",
  };
  const formattedNote = `[${labelMap[parsed.data.request_type]}] ${parsed.data.request_note}`;

  const realEmail = getRealEmail(ctx.user.email);
  const { error } = await supabase.from("member_private_details").upsert(
    {
      user_id: ctx.user.id,
      ...(realEmail ? { email: realEmail } : {}),
      data_request_status: "pending",
      data_request_note: formattedNote,
      data_requested_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) {
    return {
      status: "error",
      message: `Unable to record NDPA request: ${error.message}`,
    };
  }

  revalidatePath("/member/settings");
  return {
    status: "success",
    message:
      "Your NDPA data subject request has been recorded for the Data Protection Officer.",
  };
}
