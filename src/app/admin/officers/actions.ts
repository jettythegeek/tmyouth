"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasAnyPermission, requireAnyOfficer } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const officerTermSchema = z.object({
  position_title: z.string().trim().min(2, "Position title is required.").max(120),
  full_name: z.string().trim().min(2, "Full name is required.").max(120),
  role_id: z.string().uuid().optional().or(z.literal("")),
  biography: z.string().trim().max(2000).optional().or(z.literal("")),
  term_start: z.string().trim().optional().or(z.literal("")),
  term_end: z.string().trim().optional().or(z.literal("")),
  handover_notes: z.string().trim().max(2000).optional().or(z.literal("")),
  is_published: z.boolean().default(false),
});

async function requireOfficerManager() {
  const ctx = await requireAnyOfficer();
  if (!hasAnyPermission(ctx.permissions, ["cms.manage", "roles.manage"])) {
    throw new Error("Forbidden: missing cms.manage or roles.manage permission");
  }
  return ctx;
}

export async function createOfficerTermAction(formData: FormData) {
  const ctx = await requireOfficerManager();
  const parsed = officerTermSchema.safeParse({
    position_title: formData.get("position_title"),
    full_name: formData.get("full_name"),
    role_id: formData.get("role_id") || "",
    biography: formData.get("biography") || "",
    term_start: formData.get("term_start") || "",
    term_end: formData.get("term_end") || "",
    handover_notes: formData.get("handover_notes") || "",
    is_published: formData.get("is_published") === "on",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/officers", {
        error: parsed.error.issues[0]?.message ?? "Invalid officer term fields.",
      }),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("officer_terms")
    .insert({
      position_title: parsed.data.position_title,
      full_name: parsed.data.full_name,
      role_id: parsed.data.role_id || null,
      biography: parsed.data.biography || null,
      term_start: parsed.data.term_start || null,
      term_end: parsed.data.term_end || null,
      handover_notes: parsed.data.handover_notes || null,
      is_published: parsed.data.is_published,
      is_demo: false,
      is_current: true,
      is_past: false,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "officer_term.created",
    entityType: "officer_term",
    entityId: data?.id ?? null,
    summary: `Created officer term: ${parsed.data.position_title} (${parsed.data.full_name})`,
    metadata: { is_published: parsed.data.is_published },
  });

  revalidatePath("/admin/officers");
  revalidatePath("/about");
  revalidatePath("/");
  redirect(
    buildAdminRedirectUrl("/admin/officers", {
      success: "Officer term created.",
    }),
  );
}

export async function updateOfficerTermAction(formData: FormData) {
  const ctx = await requireOfficerManager();
  const id = String(formData.get("id") ?? "").trim();
  const parsed = officerTermSchema.safeParse({
    position_title: formData.get("position_title"),
    full_name: formData.get("full_name"),
    role_id: formData.get("role_id") || "",
    biography: formData.get("biography") || "",
    term_start: formData.get("term_start") || "",
    term_end: formData.get("term_end") || "",
    handover_notes: formData.get("handover_notes") || "",
    is_published: formData.get("is_published") === "on",
  });

  if (!id || !parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/officers", {
        error: parsed.success
          ? "Officer term ID is required."
          : parsed.error.issues[0]?.message ?? "Invalid input.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("officer_terms")
    .update({
      position_title: parsed.data.position_title,
      full_name: parsed.data.full_name,
      role_id: parsed.data.role_id || null,
      biography: parsed.data.biography || null,
      term_start: parsed.data.term_start || null,
      term_end: parsed.data.term_end || null,
      handover_notes: parsed.data.handover_notes || null,
      is_published: parsed.data.is_published,
    })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "officer_term.updated",
    entityType: "officer_term",
    entityId: id,
    summary: `Updated officer term: ${parsed.data.position_title}`,
  });

  revalidatePath("/admin/officers");
  revalidatePath("/about");
  revalidatePath("/");
  redirect(
    buildAdminRedirectUrl("/admin/officers", {
      success: "Officer term updated.",
    }),
  );
}

export async function togglePublishOfficerTermAction(formData: FormData) {
  const ctx = await requireOfficerManager();
  const id = String(formData.get("id") ?? "").trim();
  const nextPublished = formData.get("next_published") === "true";

  if (!id) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: "Missing term ID." }));
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("officer_terms")
    .update({ is_published: nextPublished })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: nextPublished ? "officer_term.published" : "officer_term.unpublished",
    entityType: "officer_term",
    entityId: id,
    summary: `${nextPublished ? "Published" : "Unpublished"} officer term`,
  });

  revalidatePath("/admin/officers");
  revalidatePath("/about");
  revalidatePath("/");
  redirect(
    buildAdminRedirectUrl("/admin/officers", {
      success: nextPublished ? "Officer term published." : "Officer term unpublished.",
    }),
  );
}

export async function markOfficerPastAction(formData: FormData) {
  const ctx = await requireOfficerManager();
  const id = String(formData.get("id") ?? "").trim();
  const handoverNotes = String(formData.get("handover_notes") ?? "").trim();

  if (!id) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: "Missing term ID." }));
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("officer_terms")
    .update({
      is_past: true,
      is_current: false,
      term_end: new Date().toISOString().slice(0, 10),
      ...(handoverNotes ? { handover_notes: handoverNotes } : {}),
    })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "officer_term.marked_past",
    entityType: "officer_term",
    entityId: id,
    summary: "Marked officer term as past / completed handover",
  });

  revalidatePath("/admin/officers");
  revalidatePath("/about");
  revalidatePath("/");
  redirect(
    buildAdminRedirectUrl("/admin/officers", {
      success: "Officer term marked as past.",
    }),
  );
}

export async function restoreOfficerCurrentAction(formData: FormData) {
  const ctx = await requireOfficerManager();
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/officers", { error: "Missing term ID." }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("officer_terms")
    .update({
      is_past: false,
      is_current: true,
      term_end: null,
    })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "officer_term.restored_current",
    entityType: "officer_term",
    entityId: id,
    summary: "Restored officer term to current executive",
  });

  revalidatePath("/admin/officers");
  revalidatePath("/about");
  revalidatePath("/");
  redirect(
    buildAdminRedirectUrl("/admin/officers", {
      success: "Officer term restored to current.",
    }),
  );
}

export async function deleteOfficerTermAction(formData: FormData) {
  const ctx = await requireOfficerManager();
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: "Missing term ID." }));
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("officer_terms")
    .select("id, is_published, position_title")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: "Officer term not found." }));
  }

  if (existing.is_published) {
    redirect(
      buildAdminRedirectUrl("/admin/officers", {
        error: "Unpublish officer terms or mark them as past instead of deleting.",
      }),
    );
  }

  const { error } = await supabase.from("officer_terms").delete().eq("id", id);
  if (error) {
    redirect(buildAdminRedirectUrl("/admin/officers", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "officer_term.deleted",
    entityType: "officer_term",
    entityId: id,
    summary: `Deleted draft officer term: ${existing.position_title}`,
  });

  revalidatePath("/admin/officers");
  redirect(
    buildAdminRedirectUrl("/admin/officers", {
      success: "Draft officer term deleted.",
    }),
  );
}
