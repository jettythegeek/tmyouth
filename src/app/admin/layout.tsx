import * as React from "react";
import { requireAnyOfficer } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { ADMIN_BOTTOM_TABS, ADMIN_NAV_ITEMS } from "@/lib/navigation";
import { PortalShell, type PortalNavItem } from "@/components/layout/PortalShell";
import { checkPermissionGate } from "@/components/admin";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAnyOfficer();

  const filteredNav: PortalNavItem[] = ADMIN_NAV_ITEMS.filter((item) =>
    checkPermissionGate(ctx.permissions, {
      permission: item.permission,
      anyPermission: item.anyPermission,
    }),
  ).map((item) => {
    const gatedOff =
      item.featureFlag !== undefined &&
      !isFeatureEnabled(ctx.featureFlags, item.featureFlag);
    return {
      href: item.href,
      label: item.label,
      iconName: item.iconName,
      badge: gatedOff ? "Gated" : item.badge,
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

  const primaryRole = ctx.roles.find((r) => r.slug !== "member")?.name ?? "Officer";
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
    >
      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6">{children}</div>
    </PortalShell>
  );
}
