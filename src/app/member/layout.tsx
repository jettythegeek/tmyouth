import type { ReactNode } from "react";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MEMBER_BOTTOM_TABS, MEMBER_NAV_ITEMS } from "@/lib/navigation";
import { PortalShell, type PortalNavItem } from "@/components/layout/PortalShell";

export const dynamic = "force-dynamic";

export default async function MemberLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await requireAuth("/member/dashboard");
  const supabase = await createClient();

  const { count: unreadCount } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.user.id)
    .eq("is_read", false);

  const unreadBadge =
    unreadCount && unreadCount > 0
      ? unreadCount > 99
        ? "99+"
        : String(unreadCount)
      : undefined;

  // Keep feature-flagged items visible so members see the honest FeatureGateNotice when clicked
  const navItems: PortalNavItem[] = MEMBER_NAV_ITEMS.map((item) => {
    if (item.href === "/member/notifications" && unreadBadge) {
      return {
        href: item.href,
        label: item.label,
        iconName: item.iconName,
        badge: unreadBadge,
      };
    }
    return {
      href: item.href,
      label: item.label,
      iconName: item.iconName,
    };
  });

  const bottomTabItems: PortalNavItem[] = MEMBER_BOTTOM_TABS.map((item) => {
    if (item.href === "/member/notifications" && unreadBadge) {
      return { ...item, badge: unreadBadge };
    }
    return item;
  });

  const userLabel =
    ctx.profile?.full_name?.trim() ||
    (ctx.profile?.username ? `@${ctx.profile.username}` : "") ||
    "TPYA Member";

  return (
    <PortalShell
      portalKind="member"
      userLabel={userLabel}
      membershipStatus={ctx.profile?.membership_status ?? "visitor"}
      navItems={navItems}
      bottomTabItems={bottomTabItems}
    >
      {children}
    </PortalShell>
  );
}
