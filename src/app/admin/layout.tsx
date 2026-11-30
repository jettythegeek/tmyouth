import * as React from "react";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { ADMIN_BOTTOM_TABS, ADMIN_NAV_ITEMS } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  PortalShell,
  type PortalNavItem,
} from "@/components/layout/PortalShell";
import { checkPermissionGate } from "@/components/admin";

export const dynamic = "force-dynamic";

function formatBadgeCount(count: number | null | undefined): string | undefined {
  if (!count || count <= 0) return undefined;
  return count > 99 ? "99+" : String(count);
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [ctx, supabase] = await Promise.all([
    requireAnyOfficer(),
    createClient(),
  ]);

  const perms = ctx.permissions;
  const canOpps = hasPermission(perms, "opportunities.moderate");
  const canMarket = hasPermission(perms, "marketplace.moderate");
  const canEnquiries = hasAnyPermission(perms, [
    "enquiries.manage",
    "enquiries.manage_sensitive",
    "welfare.manage",
  ]);
  const canSensitive = hasAnyPermission(perms, [
    "enquiries.manage_sensitive",
    "welfare.manage",
  ]);
  const canWelfare =
    hasPermission(perms, "welfare.manage") &&
    isFeatureEnabled(ctx.featureFlags, "welfare_cases");

  const [
    pendingOppsRes,
    pendingBizRes,
    openReportsRes,
    pendingReviewsRes,
    openEnquiriesRes,
    openWelfareRes,
  ] = await Promise.all([
    canOpps
      ? supabase
          .from("opportunities")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending_review")
      : Promise.resolve({ count: null }),
    canMarket
      ? supabase
          .from("businesses")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending_review")
      : Promise.resolve({ count: null }),
    canMarket
      ? supabase
          .from("listing_reports")
          .select("id", { count: "exact", head: true })
          .in("status", ["open", "reviewing"])
      : Promise.resolve({ count: null }),
    canMarket
      ? supabase
          .from("business_reviews")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending_review")
      : Promise.resolve({ count: null }),
    canEnquiries
      ? (() => {
          let q = supabase
            .from("enquiries")
            .select("id", { count: "exact", head: true })
            .in("status", ["open", "in_progress"]);
          if (!canSensitive) {
            q = q.eq("is_sensitive", false);
          }
          return q;
        })()
      : Promise.resolve({ count: null }),
    canWelfare
      ? supabase
          .from("welfare_cases")
          .select("id", { count: "exact", head: true })
          .in("status", ["open", "assigned", "in_progress"])
      : Promise.resolve({ count: null }),
  ]);

  const queueBadges: Record<string, string | undefined> = {
    "/admin/opportunities": formatBadgeCount(pendingOppsRes.count),
    "/admin/businesses": formatBadgeCount(pendingBizRes.count),
    "/admin/listings": formatBadgeCount(openReportsRes.count),
    "/admin/reviews": formatBadgeCount(pendingReviewsRes.count),
    "/admin/contacts": formatBadgeCount(openEnquiriesRes.count),
    "/admin/welfare": formatBadgeCount(openWelfareRes.count),
  };

  const filteredNav: PortalNavItem[] = ADMIN_NAV_ITEMS.filter((item) =>
    checkPermissionGate(ctx.permissions, {
      permission: item.permission,
      anyPermission: item.anyPermission,
    }),
  ).map((item) => {
    const gatedOff =
      item.featureFlag !== undefined &&
      !isFeatureEnabled(ctx.featureFlags, item.featureFlag);
    const liveBadge = !gatedOff ? queueBadges[item.href] : undefined;
    return {
      href: item.href,
      label: item.label,
      iconName: item.iconName,
      section: item.section,
      badge: gatedOff ? "Off" : liveBadge ?? item.badge,
      badgeVariant: gatedOff ? "neutral" : liveBadge ? "danger" : "gold",
    };
  });

  const allowedHrefs = new Set(filteredNav.map((item) => item.href));
  const permittedBottomTabs = ADMIN_BOTTOM_TABS.filter((tab) =>
    allowedHrefs.has(tab.href),
  );
  const filteredBottomTabs =
    permittedBottomTabs.length >= 2
      ? permittedBottomTabs
      : filteredNav.slice(0, 5);

  const primaryRole =
    ctx.roles.find((r) => r.slug !== "member")?.name ?? "Officer";
  const displayName =
    ctx.profile?.full_name?.trim() ||
    (ctx.profile?.username ? `@${ctx.profile.username}` : "") ||
    "TPYA Officer";

  return (
    <PortalShell
      portalKind="admin"
      userLabel={`${displayName} · ${primaryRole}`}
      membershipStatus={ctx.profile?.membership_status ?? null}
      navItems={filteredNav}
      bottomTabItems={filteredBottomTabs}
      switchPortalHref="/member/dashboard"
      switchPortalLabel="Member Portal"
    >
      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6">
        {children}
      </div>
    </PortalShell>
  );
}
