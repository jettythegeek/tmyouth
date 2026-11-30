"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  hasAnyPermission,
  hasPermission,
  requireAnyOfficer,
  requirePermission,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { announcementSchema } from "@/lib/validators";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl, createAdminSlug } from "@/components/admin";

export async function createAnnouncementAction(formData: FormData) {
  const ctx = await requireAnyOfficer();
  if (
    !hasAnyPermission(ctx.permissions, [
      "announcements.create",
      "announcements.publish",
    ])
  ) {
    throw new Error("Forbidden: missing announcement permissions");
  }

  const parsed = announcementSchema.safeParse({
    title: formData.get("title"),
    excerpt: formData.get("excerpt") || "",
    body: formData.get("body"),
    audience: formData.get("audience") || "public",
    priority: formData.get("priority") || "normal",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/announcements", {
        error: parsed.error.issues[0]?.message ?? "Invalid announcement details.",
      }),
    );
  }

  const requestedStatus = String(formData.get("initial_status") ?? "draft");
  const canPublish = hasPermission(ctx.permissions, "announcements.publish");
  const status =
    requestedStatus === "published" && canPublish
      ? "published"
      : requestedStatus === "pending_review"
        ? "pending_review"
        : "draft";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .insert({
      slug: createAdminSlug(parsed.data.title),
      title: parsed.data.title,
      excerpt: parsed.data.excerpt || null,
      body: parsed.data.body,
      audience: parsed.data.audience,
      priority: parsed.data.priority,
      status,
      is_demo: false,
      author_id: ctx.user.id,
      ...(status === "published"
        ? { reviewer_id: ctx.user.id, published_at: new Date().toISOString() }
        : {}),
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/announcements", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `announcement.${status === "published" ? "published" : "created"}`,
    entityType: "announcement",
    entityId: data?.id ?? null,
    summary: `Created announcement "${parsed.data.title}" (${status})`,
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/announcements");
  redirect(
    buildAdminRedirectUrl("/admin/announcements", {
      success: `Announcement saved as ${status.replaceAll("_", " ")}.`,
    }),
  );
}

export async function transitionAnnouncementAction(formData: FormData) {
  const ctx = await requireAnyOfficer();
  const id = String(formData.get("id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();
  const rejectionReason = String(formData.get("rejection_reason") ?? "").trim();

  if (
    !id ||
    !["draft", "pending_review", "published", "rejected", "archived"].includes(
      nextStatus,
    )
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/announcements", {
        error: "Invalid announcement status transition.",
      }),
    );
  }

  const canPublish = hasPermission(ctx.permissions, "announcements.publish");
  const canCreate = hasPermission(ctx.permissions, "announcements.create");

  if (["published", "rejected", "archived"].includes(nextStatus)) {
    if (!canPublish) {
      throw new Error("Forbidden: missing announcements.publish permission");
    }
  } else if (!canPublish && !canCreate) {
    throw new Error("Forbidden: missing announcements permission");
  }

  if (nextStatus === "rejected" && rejectionReason.length < 4) {
    redirect(
      buildAdminRedirectUrl("/admin/announcements", {
        error: "Rejection reason is required (min 4 characters).",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("announcements")
    .update({
      status: nextStatus,
      reviewer_id: canPublish ? ctx.user.id : null,
      rejection_reason: nextStatus === "rejected" ? rejectionReason : null,
      ...(nextStatus === "published"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/announcements", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `announcement.${nextStatus}`,
    entityType: "announcement",
    entityId: id,
    summary: `Transitioned announcement to ${nextStatus}`,
    metadata: rejectionReason ? { rejection_reason: rejectionReason } : {},
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/announcements");
  redirect(
    buildAdminRedirectUrl("/admin/announcements", {
      success: `Announcement marked ${nextStatus.replaceAll("_", " ")}.`,
    }),
  );
}

export async function deleteAnnouncementAction(formData: FormData) {
  const ctx = await requirePermission("announcements.publish", {
    redirectOnDenied: false,
  });
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/announcements", { error: "Missing ID." }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) {
    redirect(buildAdminRedirectUrl("/admin/announcements", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "announcement.deleted",
    entityType: "announcement",
    entityId: id,
    summary: "Deleted announcement",
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/announcements");
  redirect(
    buildAdminRedirectUrl("/admin/announcements", {
      success: "Announcement deleted.",
    }),
  );
}
