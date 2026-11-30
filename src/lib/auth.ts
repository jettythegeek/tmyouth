import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getFeatureFlags } from "@/lib/settings";
import type { FeatureFlags } from "@/lib/feature-flags";
import type { Database } from "@/types/database";

export type PermissionCode =
  | "roles.manage"
  | "settings.manage"
  | "audit.view"
  | "members.read"
  | "members.view_private"
  | "members.manage_status"
  | "applications.review"
  | "directory.manage"
  | "cms.manage"
  | "media.manage"
  | "announcements.create"
  | "announcements.publish"
  | "constitution.edit"
  | "constitution.approve"
  | "opportunities.moderate"
  | "marketplace.moderate"
  | "events.manage"
  | "events.checkin"
  | "enquiries.manage"
  | "enquiries.manage_sensitive"
  | "welfare.manage"
  | "committees.manage"
  | "projects.manage"
  | "documents.manage"
  | "documents.approve"
  | "finance.manage"
  | "finance.view_reports"
  | "polls.manage"
  | "notifications.send";

export type MemberProfileRow =
  Database["public"]["Tables"]["member_profiles"]["Row"];

export interface ActiveRoleSummary {
  assignmentId: string;
  roleId: string;
  slug: string;
  name: string;
  scopeType: string;
  scopeId: string | null;
}

export interface MemberContext {
  user: User;
  profile: MemberProfileRow | null;
  roles: ActiveRoleSummary[];
  permissions: PermissionCode[];
  isOfficer: boolean;
  isVerifiedMember: boolean;
  featureFlags: FeatureFlags;
}

export function hasPermission(
  permissions: readonly string[],
  code: PermissionCode,
): boolean {
  return permissions.includes(code);
}

export function hasAnyPermission(
  permissions: readonly string[],
  codes: readonly PermissionCode[],
): boolean {
  return codes.some((code) => permissions.includes(code));
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return data.user;
  } catch {
    return null;
  }
});

export const getCurrentMemberContext = cache(
  async (): Promise<MemberContext | null> => {
    const user = await getCurrentUser();
    if (!user) return null;

    const supabase = await createClient();
    const nowIso = new Date().toISOString();

    const [{ data: profile }, { data: assignments }, featureFlags] =
      await Promise.all([
        supabase
          .from("member_profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("role_assignments")
          .select("id, role_id, scope_type, scope_id, starts_at, ends_at")
          .eq("user_id", user.id)
          .is("revoked_at", null)
          .lte("starts_at", nowIso),
        getFeatureFlags(),
      ]);

    const activeAssignments = (assignments ?? []).filter(
      (item) => !item.ends_at || item.ends_at >= nowIso,
    );

    const roleIds = Array.from(
      new Set(activeAssignments.map((a) => a.role_id)),
    );

    let roles: ActiveRoleSummary[] = [];
    const permissionSet = new Set<PermissionCode>();

    if (roleIds.length > 0) {
      const [{ data: roleRows }, { data: rpRows }] = await Promise.all([
        supabase.from("roles").select("id, slug, name").in("id", roleIds),
        supabase
          .from("role_permissions")
          .select("role_id, permission_id")
          .in("role_id", roleIds),
      ]);

      const roleMap = new Map(
        (roleRows ?? []).map((r) => [r.id, { slug: r.slug, name: r.name }]),
      );

      roles = activeAssignments
        .map((a) => {
          const role = roleMap.get(a.role_id);
          if (!role) return null;
          return {
            assignmentId: a.id,
            roleId: a.role_id,
            slug: role.slug,
            name: role.name,
            scopeType: a.scope_type,
            scopeId: a.scope_id,
          };
        })
        .filter((r): r is ActiveRoleSummary => r !== null);

      const permIds = Array.from(
        new Set((rpRows ?? []).map((rp) => rp.permission_id)),
      );
      if (permIds.length > 0) {
        const { data: permRows } = await supabase
          .from("permissions")
          .select("id, code")
          .in("id", permIds);
        for (const p of permRows ?? []) {
          permissionSet.add(p.code as PermissionCode);
        }
      }
    }

    const isOfficer = roles.some((r) => r.slug !== "member");
    const isVerifiedMember = profile?.membership_status === "verified";

    return {
      user,
      profile: profile ?? null,
      roles,
      permissions: Array.from(permissionSet),
      isOfficer,
      isVerifiedMember,
      featureFlags,
    };
  },
);

export async function requireAuth(nextPath = "/member/dashboard"): Promise<MemberContext> {
  const ctx = await getCurrentMemberContext();
  if (!ctx) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return ctx;
}

export async function requireAnyOfficer(): Promise<MemberContext> {
  const ctx = await requireAuth("/admin/overview");
  if (!ctx.isOfficer && ctx.permissions.length === 0) {
    redirect("/member/dashboard?error=unauthorized_admin");
  }
  return ctx;
}

export async function requirePermission(
  code: PermissionCode,
  options?: { redirectOnDenied?: boolean },
): Promise<MemberContext> {
  const ctx = await requireAnyOfficer();
  if (!hasPermission(ctx.permissions, code)) {
    if (options?.redirectOnDenied === false) {
      throw new Error(`Forbidden: missing ${code} permission`);
    }
    redirect("/admin/overview?error=forbidden");
  }
  return ctx;
}
