"use server";

import { getCurrentUser } from "@/lib/auth";
import { generateEnquiryReference } from "@/lib/format";
import { checkEnquiryRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { contactEnquirySchema } from "@/lib/validators";

export interface ContactActionState {
  success: boolean;
  referenceNumber?: string;
  error?: string;
  fieldErrors?: Partial<
    Record<
      | "sender_name"
      | "sender_contact"
      | "category"
      | "subject"
      | "message"
      | "consent_given",
      string
    >
  >;
}

export async function submitContactEnquiry(
  _prevState: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  const raw = {
    sender_name: String(formData.get("sender_name") ?? ""),
    sender_contact: String(formData.get("sender_contact") ?? ""),
    category: String(formData.get("category") ?? "general"),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
    consent_given: formData.get("consent_given") === "on",
    website_hp: String(formData.get("website_hp") ?? ""),
  };

  const parsed = contactEnquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: ContactActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        typeof key === "string" &&
        key !== "website_hp" &&
        !(key in fieldErrors)
      ) {
        fieldErrors[key as keyof NonNullable<ContactActionState["fieldErrors"]>] =
          issue.message;
      }
    }
    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check the highlighted fields and try again.",
      fieldErrors,
    };
  }

  const ipHash = await getClientIpHash();
  const rate = await checkEnquiryRateLimit(ipHash, 5, 15);
  if (!rate.allowed) {
    return {
      success: false,
      error:
        "Too many enquiries were submitted from your connection recently. Please wait 15 minutes before trying again.",
    };
  }

  const [supabase, user] = await Promise.all([
    createClient(),
    getCurrentUser(),
  ]);

  const referenceNumber = generateEnquiryReference();

  const { error } = await supabase.from("enquiries").insert({
    reference_number: referenceNumber,
    user_id: user?.id ?? null,
    sender_name: parsed.data.sender_name,
    sender_contact: parsed.data.sender_contact,
    category: parsed.data.category,
    subject: parsed.data.subject,
    message: parsed.data.message,
    consent_given: true,
    status: "open",
    ip_hash: ipHash,
  });

  if (error) {
    return {
      success: false,
      error:
        "We could not submit your enquiry right now. Please try again shortly.",
    };
  }

  return {
    success: true,
    referenceNumber,
  };
}
