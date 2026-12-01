import type { ReactNode } from "react";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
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

  const [{ count: unreadCount }, { data: unreadThreads }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ctx.user.id)
      .eq("is_read", false),
    supabase
      .from("marketplace_conversations")
      .select("seller_id, buyer_id, seller_unread_count, buyer_unread_count")
      .or(`seller_id.eq.${ctx.user.id},buyer_id.eq.${ctx.user.id}`),
  ]);

  const unreadMsgCount = (unreadThreads ?? []).reduce((sum, conv) => {
    if (conv.seller_id === ctx.user.id) return sum + conv.seller_unread_count;
    if (conv.buyer_id === ctx.user.id) return sum + conv.buyer_unread_count;
    return sum;
  }, 0);

  const unreadBadge =
    unreadCount && unreadCount > 0
      ? unreadCount > 99
        ? "99+"
        : String(unreadCount)
      : undefined;

  const unreadMessagesBadge =
    unreadMsgCount > 0
      ? unreadMsgCount > 99
        ? "99+"
        : String(unreadMsgCount)
      : undefined;

  // Filter out disabled feature-flagged items and preserve section grouping
  const navItems: PortalNavItem[] = MEMBER_NAV_ITEMS.filter(
    (item) => !item.featureFlag || isFeatureEnabled(ctx.featureFlags, item.featureFlag),
  ).map((item) => {
    const base: PortalNavItem = {
      href: item.href,
      label: item.label,
      iconName: item.iconName,
      section: item.section,
    };
    if (item.href === "/member/notifications" && unreadBadge) {
      return { ...base, badge: unreadBadge };
    }
    if (item.href === "/member/messages" && unreadMessagesBadge) {
      return { ...base, badge: unreadMessagesBadge };
    }
    return base;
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

  const canSwitchToAdmin = ctx.isOfficer || ctx.permissions.length > 0;

  return (
    <PortalShell
      portalKind="member"
      userLabel={userLabel}
      membershipStatus={ctx.profile?.membership_status ?? "visitor"}
      navItems={navItems}
      bottomTabItems={bottomTabItems}
      switchPortalHref={canSwitchToAdmin ? "/admin/overview" : undefined}
      switchPortalLabel={canSwitchToAdmin ? "Executive Admin Portal" : undefined}
    >
      {children}
    </PortalShell>
  );
}
