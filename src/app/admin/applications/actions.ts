"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { sendPushToUsers } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const approveSchema = z.object({
  application_id: z.string().uuid("Invalid application ID."),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

const noteRequiredSchema = z.object({
  application_id: z.string().uuid("Invalid application ID."),
  note: z.string().trim().min(5, "Provide a clear reason or note (min 5 characters).").max(1000),
});

export async function approveApplicationAction(formData: FormData) {
  await requirePermission("applications.review", { redirectOnDenied: false });
  const parsed = approveSchema.safeParse({
    application_id: formData.get("application_id"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/applications", {
        error: parsed.error.issues[0]?.message ?? "Invalid approval submission.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: approvalData, error } = await supabase.rpc(
    "approve_membership_application",
    {
      p_application_id: parsed.data.application_id,
      p_notes: parsed.data.notes || undefined,
    },
  );

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/applications", {
        error: error.message,
      }),
    );
  }

  const approved = (approvalData ?? {}) as {
    user_id?: string;
    membership_number?: string;
  };
  if (approved.user_id) {
    await sendPushToUsers({
      userIds: [approved.user_id],
      category: "membership",
      payload: {
        title: "TPYA Membership Approved",
        body: approved.membership_number
          ? `Welcome to TPYA! Your membership number is ${approved.membership_number}. View your digital ID card now.`
          : "Your TPYA membership application has been approved!",
        url: "/member/membership",
        category: "membership",
      },
    });
  }

  revalidatePath("/admin/applications");
  revalidatePath("/admin/members");
  revalidatePath("/admin/overview");
  redirect(
    buildAdminRedirectUrl("/admin/applications", {
      status: "approved",
      success: "Application approved and membership number + QR card issued.",
    }),
  );
}

export async function requestClarificationAction(formData: FormData) {
  await requirePermission("applications.review", { redirectOnDenied: false });
  const parsed = noteRequiredSchema.safeParse({
    application_id: formData.get("application_id"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/applications", {
        error: parsed.error.issues[0]?.message ?? "Clarification note is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: appRow } = await supabase
    .from("membership_applications")
    .select("user_id")
    .eq("id", parsed.data.application_id)
    .maybeSingle();

  const { error } = await supabase.rpc("request_application_clarification", {
    p_application_id: parsed.data.application_id,
    p_note: parsed.data.note,
  });

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/applications", {
        error: error.message,
      }),
    );
  }

  if (appRow?.user_id) {
    await sendPushToUsers({
      userIds: [appRow.user_id],
      category: "membership",
      payload: {
        title: "Clarification Requested on Your TPYA Application",
        body: parsed.data.note.slice(0, 180),
        url: "/member/membership",
        category: "membership",
      },
    });
  }

  revalidatePath("/admin/applications");
  revalidatePath("/admin/overview");
  redirect(
    buildAdminRedirectUrl("/admin/applications", {
      status: "clarification_requested",
      success: "Clarification request sent to applicant.",
    }),
  );
}

export async function rejectApplicationAction(formData: FormData) {
  await requirePermission("applications.review", { redirectOnDenied: false });
  const parsed = noteRequiredSchema.safeParse({
    application_id: formData.get("application_id"),
    note: formData.get("reason"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/applications", {
        error: parsed.error.issues[0]?.message ?? "Rejection reason is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: appRow } = await supabase
    .from("membership_applications")
    .select("user_id")
    .eq("id", parsed.data.application_id)
    .maybeSingle();

  const { error } = await supabase.rpc("reject_membership_application", {
    p_application_id: parsed.data.application_id,
    p_reason: parsed.data.note,
  });

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/applications", {
        error: error.message,
      }),
    );
  }

  if (appRow?.user_id) {
    await sendPushToUsers({
      userIds: [appRow.user_id],
      category: "membership",
      payload: {
        title: "TPYA Membership Application Update",
        body: `Your application was not approved at this time: ${parsed.data.note.slice(0, 150)}`,
        url: "/member/membership",
        category: "membership",
      },
    });
  }

  revalidatePath("/admin/applications");
  revalidatePath("/admin/overview");
  redirect(
    buildAdminRedirectUrl("/admin/applications", {
      status: "rejected",
      success: "Application rejected and applicant notified.",
    }),
  );
}

export async function markUnderReviewAction(formData: FormData) {
  const ctx = await requirePermission("applications.review", {
    redirectOnDenied: false,
  });
  const applicationId = String(formData.get("application_id") ?? "").trim();
  if (!applicationId) {
    redirect(
      buildAdminRedirectUrl("/admin/applications", {
        error: "Application ID is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("membership_applications")
    .update({
      status: "under_review",
      reviewer_id: ctx.user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", applicationId);

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/applications", {
        error: error.message,
      }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "membership.application_under_review",
    entityType: "membership_application",
    entityId: applicationId,
    summary: "Marked membership application as under review",
  });

  revalidatePath("/admin/applications");
  redirect(
    buildAdminRedirectUrl("/admin/applications", {
      status: "under_review",
      success: "Application moved to Under Review.",
    }),
  );
}
