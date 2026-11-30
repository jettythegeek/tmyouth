"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const assignRoleSchema = z.object({
  user_id: z.string().uuid("Select a valid member."),
  role_id: z.string().uuid("Select a valid role."),
  scope_type: z.enum(["global", "committee"]).default("global"),
  scope_id: z.string().trim().max(120).optional().or(z.literal("")),
  ends_at: z.string().trim().optional().or(z.literal("")),
});

export async function assignRoleAction(formData: FormData) {
  const ctx = await requirePermission("roles.manage", { redirectOnDenied: false });
  const parsed = assignRoleSchema.safeParse({
    user_id: formData.get("user_id"),
    role_id: formData.get("role_id"),
    scope_type: formData.get("scope_type") || "global",
    scope_id: formData.get("scope_id") || "",
    ends_at: formData.get("ends_at") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/roles", {
        error: parsed.error.issues[0]?.message ?? "Invalid role assignment input.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: role } = await supabase
    .from("roles")
    .select("id, slug, name")
    .eq("id", parsed.data.role_id)
    .maybeSingle();

  if (!role) {
    redirect(buildAdminRedirectUrl("/admin/roles", { error: "Selected role not found." }));
  }

  const { data: assignment, error } = await supabase
    .from("role_assignments")
    .insert({
      user_id: parsed.data.user_id,
      role_id: parsed.data.role_id,
      scope_type: parsed.data.scope_type,
      scope_id: parsed.data.scope_id || null,
      assigned_by: ctx.user.id,
      ends_at: parsed.data.ends_at ? new Date(parsed.data.ends_at).toISOString() : null,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/roles", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "rbac.role_assigned",
    entityType: "role_assignment",
    entityId: assignment?.id ?? null,
    summary: `Assigned role "${role.name}" (${role.slug}) to user ${parsed.data.user_id}`,
    metadata: {
      target_user_id: parsed.data.user_id,
      role_slug: role.slug,
      scope_type: parsed.data.scope_type,
      scope_id: parsed.data.scope_id || null,
    },
  });

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/roles");
  redirect(
    buildAdminRedirectUrl("/admin/roles", {
      success: `Assigned "${role.name}" successfully.`,
    }),
  );
}

export async function revokeRoleAction(formData: FormData) {
  const ctx = await requirePermission("roles.manage", { redirectOnDenied: false });
  const assignmentId = String(formData.get("assignment_id") ?? "").trim();

  if (!assignmentId) {
    redirect(
      buildAdminRedirectUrl("/admin/roles", { error: "Assignment ID is required." }),
    );
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("role_assignments")
    .select("id, user_id, role_id")
    .eq("id", assignmentId)
    .maybeSingle();

  if (!existing) {
    redirect(buildAdminRedirectUrl("/admin/roles", { error: "Assignment not found." }));
  }

  const { data: targetRole } = await supabase
    .from("roles")
    .select("slug, name")
    .eq("id", existing.role_id)
    .maybeSingle();

  if (targetRole?.slug === "member") {
    redirect(
      buildAdminRedirectUrl("/admin/roles", {
        error: "The base Member role cannot be revoked.",
      }),
    );
  }

  if (existing.user_id === ctx.user.id && targetRole?.slug === "super_admin") {
    redirect(
      buildAdminRedirectUrl("/admin/roles", {
        error: "You cannot revoke your own Super Admin role to prevent admin lockout.",
      }),
    );
  }

  const { error } = await supabase
    .from("role_assignments")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", assignmentId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/roles", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "rbac.role_revoked",
    entityType: "role_assignment",
    entityId: assignmentId,
    summary: `Revoked "${targetRole?.name ?? "role"}" from user ${existing.user_id}`,
    metadata: {
      target_user_id: existing.user_id,
      role_id: existing.role_id,
      role_slug: targetRole?.slug ?? null,
    },
  });

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/roles");
  redirect(
    buildAdminRedirectUrl("/admin/roles", {
      success: "Role assignment revoked.",
    }),
  );
}
