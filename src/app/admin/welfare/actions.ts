"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createNotification, recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const welfareNoteSchema = z.object({
  case_id: z.string().uuid("Invalid welfare case ID."),
  note: z.string().trim().min(3, "Note cannot be empty.").max(4000),
  is_private_officer_note: z.boolean().default(true),
});

async function requireWelfareOfficerAndFlag() {
  const ctx = await requirePermission("welfare.manage", {
    redirectOnDenied: false,
  });
  if (!isFeatureEnabled(ctx.featureFlags, "welfare_cases")) {
    throw new Error("Welfare module is currently disabled by governance feature flags.");
  }
  return ctx;
}

export async function updateWelfareCaseAction(formData: FormData) {
  const ctx = await requireWelfareOfficerAndFlag();

  const caseId = String(formData.get("case_id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const assignToSelf = formData.get("assign_to_self") === "on";
  const assignedTo = String(formData.get("assigned_to") ?? "").trim();

  if (
    !caseId ||
    !["open", "assigned", "in_progress", "resolved", "closed"].includes(status)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/welfare", {
        error: "Invalid welfare case update.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("welfare_cases")
    .select("id, reference_number, reporter_id, assigned_to")
    .eq("id", caseId)
    .maybeSingle();

  if (!existing) {
    redirect(
      buildAdminRedirectUrl("/admin/welfare", {
        error: "Welfare case not found.",
      }),
    );
  }

  const nextAssignee = assignToSelf
    ? ctx.user.id
    : assignedTo || existing.assigned_to || null;

  const { error } = await supabase
    .from("welfare_cases")
    .update({
      status,
      assigned_to: nextAssignee,
    })
    .eq("id", caseId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/welfare", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `welfare_case.${status}`,
    entityType: "welfare_case",
    entityId: caseId,
    summary: `Updated welfare case ${existing.reference_number} status to ${status}`,
  });

  revalidatePath("/admin/welfare");
  redirect(
    buildAdminRedirectUrl("/admin/welfare", {
      success: `Welfare case ${existing.reference_number} updated.`,
    }),
  );
}

export async function addWelfareCaseNoteAction(formData: FormData) {
  const ctx = await requireWelfareOfficerAndFlag();

  const parsed = welfareNoteSchema.safeParse({
    case_id: formData.get("case_id"),
    note: formData.get("note"),
    is_private_officer_note: formData.get("is_private_officer_note") === "on",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/welfare", {
        error: parsed.error.issues[0]?.message ?? "Invalid welfare note.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("welfare_cases")
    .select("id, reference_number, reporter_id")
    .eq("id", parsed.data.case_id)
    .maybeSingle();

  if (!existing) {
    redirect(
      buildAdminRedirectUrl("/admin/welfare", {
        error: "Welfare case not found.",
      }),
    );
  }

  const { error } = await supabase.from("welfare_case_notes").insert({
    case_id: parsed.data.case_id,
    author_id: ctx.user.id,
    is_private_officer_note: parsed.data.is_private_officer_note,
    note: parsed.data.note,
  });

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/welfare", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: parsed.data.is_private_officer_note
      ? "welfare_case.private_note_added"
      : "welfare_case.public_note_added",
    entityType: "welfare_case",
    entityId: existing.id,
    summary: `Posted ${parsed.data.is_private_officer_note ? "private officer" : "member-visible"} note on ${existing.reference_number}`,
  });

  if (!parsed.data.is_private_officer_note) {
    await createNotification({
      userId: existing.reporter_id,
      title: `Welfare Case Update (${existing.reference_number})`,
      body: "A Welfare Officer posted a new update on your welfare case.",
      category: "system",
      linkUrl: "/member/welfare",
    });
  }

  revalidatePath("/admin/welfare");
  redirect(
    buildAdminRedirectUrl("/admin/welfare", {
      success: `Note added to ${existing.reference_number}.`,
    }),
  );
}
