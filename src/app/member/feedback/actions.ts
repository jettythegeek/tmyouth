"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { generateEnquiryReference } from "@/lib/format";
import { contactEnquirySchema } from "@/lib/validators";
import type { ActionState } from "@/components/member/actionTypes";

export async function submitFeedbackAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/feedback");
  const supabase = await createClient();

  const parsed = contactEnquirySchema.safeParse({
    sender_name: formData.get("sender_name") ?? "",
    sender_contact: formData.get("sender_contact") ?? "",
    category: formData.get("category") ?? "",
    subject: formData.get("subject") ?? "",
    message: formData.get("message") ?? "",
    consent_given: formData.get("consent_given") === "on",
    website_hp: formData.get("website_hp") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted feedback fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;
  const reference = generateEnquiryReference();
  const isSensitive =
    data.category === "welfare" || data.category === "complaint";

  const { error } = await supabase.from("enquiries").insert({
    user_id: ctx.user.id,
    reference_number: reference,
    sender_name: data.sender_name,
    sender_contact: data.sender_contact,
    category: data.category,
    subject: data.subject,
    message: data.message,
    consent_given: true,
    is_sensitive: isSensitive,
    status: "open",
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to submit feedback: ${error.message}`,
    };
  }

  revalidatePath("/member/feedback");
  return {
    status: "success",
    message: `Submitted! Your tracking reference is ${reference}.`,
  };
}

const replySchema = z.object({
  enquiry_id: z.string().uuid(),
  body: z
    .string()
    .trim()
    .min(2, "Reply cannot be empty.")
    .max(2000, "Reply is too long."),
});

export async function replyToEnquiryAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/feedback");
  const supabase = await createClient();

  const parsed = replySchema.safeParse({
    enquiry_id: formData.get("enquiry_id") ?? "",
    body: formData.get("body") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please write a valid follow-up message.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { error } = await supabase.from("enquiry_messages").insert({
    enquiry_id: parsed.data.enquiry_id,
    sender_id: ctx.user.id,
    is_staff_reply: false,
    body: parsed.data.body,
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to send reply: ${error.message}`,
    };
  }

  revalidatePath("/member/feedback");
  return {
    status: "success",
    message: "Your follow-up message has been sent.",
  };
}
