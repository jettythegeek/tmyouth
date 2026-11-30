"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasAnyPermission, requireAnyOfficer } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const replySchema = z.object({
  enquiry_id: z.string().uuid("Invalid enquiry ID."),
  body: z.string().trim().min(3, "Reply cannot be empty.").max(3000),
});

async function authorizeEnquiryAccess(enquiryId: string) {
  const ctx = await requireAnyOfficer();
  const canGeneral = hasAnyPermission(ctx.permissions, [
    "enquiries.manage",
    "enquiries.manage_sensitive",
  ]);
  const canSensitive = hasAnyPermission(ctx.permissions, [
    "enquiries.manage_sensitive",
    "welfare.manage",
  ]);

  if (!canGeneral && !canSensitive) {
    throw new Error("Forbidden: missing enquiry management permissions");
  }

  const supabase = await createClient();
  const { data: enquiry } = await supabase
    .from("enquiries")
    .select("id, reference_number, subject, is_sensitive, user_id")
    .eq("id", enquiryId)
    .maybeSingle();

  if (!enquiry) {
    redirect(
      buildAdminRedirectUrl("/admin/contacts", {
        error: "Enquiry not found or restricted.",
      }),
    );
  }

  if (enquiry.is_sensitive && !canSensitive) {
    throw new Error(
      "Forbidden: sensitive welfare/complaint enquiries require enquiries.manage_sensitive or welfare.manage",
    );
  }
  if (!enquiry.is_sensitive && !canGeneral && !canSensitive) {
    throw new Error("Forbidden: missing enquiries.manage permission");
  }

  return { ctx, supabase, enquiry };
}

export async function replyEnquiryAction(formData: FormData) {
  const parsed = replySchema.safeParse({
    enquiry_id: formData.get("enquiry_id"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/contacts", {
        error: parsed.error.issues[0]?.message ?? "Invalid reply.",
      }),
    );
  }

  const { ctx, supabase, enquiry } = await authorizeEnquiryAccess(
    parsed.data.enquiry_id,
  );

  const { error } = await supabase.from("enquiry_messages").insert({
    enquiry_id: enquiry.id,
    sender_id: ctx.user.id,
    is_staff_reply: true,
    body: parsed.data.body,
  });

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/contacts", { error: error.message }));
  }

  const { error: statusUpdateErr } = await supabase
    .from("enquiries")
    .update({ status: "in_progress", assigned_to: ctx.user.id })
    .eq("id", enquiry.id)
    .eq("status", "open");

  if (statusUpdateErr) {
    console.error("Failed to advance enquiry status:", statusUpdateErr.message);
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "enquiry.staff_replied",
    entityType: "enquiry",
    entityId: enquiry.id,
    summary: `Replied to enquiry ${enquiry.reference_number}`,
    metadata: { is_sensitive: Boolean(enquiry.is_sensitive) },
  });

  if (enquiry.user_id) {
    await createNotification({
      userId: enquiry.user_id,
      title: `Response on Enquiry ${enquiry.reference_number}`,
      body: `An officer responded to "${enquiry.subject}".`,
      category: "system",
      linkUrl: "/member/feedback",
    });
  }

  revalidatePath("/admin/contacts");
  revalidatePath("/member/feedback");
  redirect(
    buildAdminRedirectUrl("/admin/contacts", {
      success: `Reply posted to ${enquiry.reference_number}.`,
    }),
  );
}

export async function updateEnquiryStatusAction(formData: FormData) {
  const enquiryId = String(formData.get("enquiry_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();
  const rawAssignee = String(formData.get("assigned_to") ?? "").trim();

  if (
    !enquiryId ||
    !["open", "in_progress", "resolved", "closed"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/contacts", {
        error: "Invalid enquiry status update.",
      }),
    );
  }

  const { ctx, supabase, enquiry } = await authorizeEnquiryAccess(enquiryId);
  const { error } = await supabase
    .from("enquiries")
    .update({
      status: nextStatus,
      ...(rawAssignee ? { assigned_to: rawAssignee } : {}),
    })
    .eq("id", enquiry.id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/contacts", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `enquiry.${nextStatus}`,
    entityType: "enquiry",
    entityId: enquiry.id,
    summary: `Updated enquiry ${enquiry.reference_number} status to ${nextStatus}`,
  });

  revalidatePath("/admin/contacts");
  revalidatePath("/member/feedback");
  redirect(
    buildAdminRedirectUrl("/admin/contacts", {
      success: `Enquiry ${enquiry.reference_number} marked ${nextStatus.replaceAll("_", " ")}.`,
    }),
  );
}
