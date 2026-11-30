"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, LogOut } from "@/components/icons";
import { motion } from "motion/react";
import {
  motionTokens,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";
import {
  Highlight,
  HighlightItem,
  PageTransition,
} from "@/components/animate-ui";
import { clearPrivateServiceWorkerCache } from "@/components/pwa/pwa-utils";
import { MobileDrawer } from "./MobileDrawer";
import { NavIcon } from "./navIcons";
import { TpyaBrandMark } from "./TpyaBrandMark";
import { Badge } from "../ui/Badge";
import { StatusBadge } from "../ui/StatusBadge";

export interface PortalNavItem {
  href: string;
  label: string;
  iconName: string;
  badge?: string;
  badgeVariant?: "gold" | "danger" | "forest" | "neutral";
  section?: string;
}

export interface PortalShellProps {
  portalKind: "member" | "admin";
  userLabel: string;
  membershipStatus?: string | null;
  navItems: PortalNavItem[];
  bottomTabItems?: PortalNavItem[];
  switchPortalHref?: string;
  switchPortalLabel?: string;
  children: React.ReactNode;
}

function isPortalPathActive(pathname: string, href: string): boolean {
  if (href === "/member" || href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function groupNavItems(
  items: PortalNavItem[],
): Array<{ section: string | null; items: PortalNavItem[] }> {
  const groups: Array<{ section: string | null; items: PortalNavItem[] }> = [];
  for (const item of items) {
    const section = item.section ?? null;
    const last = groups[groups.length - 1];
    if (last && last.section === section) {
      last.items.push(item);
    } else {
      groups.push({ section, items: [item] });
    }
  }
  return groups;
}

export function PortalShell({
  portalKind,
  userLabel,
  membershipStatus = null,
  navItems,
  bottomTabItems,
  switchPortalHref,
  switchPortalLabel,
  children,
}: PortalShellProps) {
  const pathname = usePathname() ?? "/";
  const reduce = useShouldReduceMotion();
  const portalTitle =
    portalKind === "admin" ? "Executive Admin" : "Member Portal";
  const activeNavHref =
    navItems.find((item) => isPortalPathActive(pathname, item.href))?.href ??
    null;
  const mobileTabs = (
    bottomTabItems && bottomTabItems.length > 0 ? bottomTabItems : navItems
  ).slice(0, 5);

  const navGroups = React.useMemo(() => groupNavItems(navItems), [navItems]);
  const hasSections = navGroups.some((g) => g.section !== null);

  const renderNavLinkContent = (item: PortalNavItem) => (
    <>
      <span className="inline-flex min-w-0 items-center gap-2.5">
        <NavIcon name={item.iconName} className="size-4.5 shrink-0" />
        <span className="truncate">{item.label}</span>
      </span>
      {item.badge && (
        <Badge
          variant={item.badgeVariant ?? "gold"}
          className="shrink-0 px-2 py-0.5 text-[11px]"
        >
          {item.badge}
        </Badge>
      )}
    </>
  );

  const renderNavLinks = (enableHighlight = false) => {
    if (!enableHighlight || hasSections) {
      return (
        <div className="space-y-4">
          {navGroups.map((group, idx) => (
            <div key={group.section ?? `group-${idx}`} className="space-y-1">
              {group.section && (
                <p className="px-3.5 pt-1 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted">
                  {group.section}
                </p>
              )}
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const active = isPortalPathActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={[
                          "flex min-h-11 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                          active
                            ? "border-l-4 border-[#1C4425] bg-[#E5F0D5] font-semibold text-[#1C4425]"
                            : "text-ink/85 hover:bg-[#F1F8E7] hover:text-[#1C4425]",
                        ].join(" ")}
                      >
                        {renderNavLinkContent(item)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      );
    }

    return (
      <Highlight
        as="ul"
        hover
        mode="parent"
        controlledItems
        value={activeNavHref}
        className="rounded-xl bg-[#E5F0D5]/80"
        containerClassName="flex flex-col gap-1"
      >
        {navItems.map((item) => {
          const active = isPortalPathActive(pathname, item.href);
          return (
            <HighlightItem key={item.href} as="li" value={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "relative z-1 flex min-h-11 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "border-l-4 border-[#1C4425] bg-[#E5F0D5] font-semibold text-[#1C4425]"
                    : "text-ink/85 hover:text-[#1C4425]",
                ].join(" ")}
              >
                {renderNavLinkContent(item)}
              </Link>
            </HighlightItem>
          );
        })}
      </Highlight>
    );
  };

  const renderFooterActions = () => (
    <div className="space-y-1">
      {switchPortalHref && switchPortalLabel && (
        <Link
          href={switchPortalHref}
          className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-[#F1F8E7] px-3.5 text-sm font-semibold text-[#1C4425] transition-colors hover:bg-[#E5F0D5]"
        >
          <span className="truncate">{switchPortalLabel}</span>
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      )}
      <Link
        href="/"
        className="flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-medium text-muted transition-colors hover:bg-soft hover:text-ink"
      >
        <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
        <span>Back to Public Site</span>
      </Link>
      <form
        action="/auth/signout"
        method="post"
        onSubmit={() => {
          clearPrivateServiceWorkerCache();
        }}
      >
        <button
          type="submit"
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 text-left text-sm font-medium text-[#991b1b] transition-colors hover:bg-[#fef2f2]"
        >
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </form>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink lg:flex-row">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#DCE7D8] lg:bg-surface">
        <div className="flex items-center justify-between gap-2 border-b border-[#DCE7D8] px-5 py-4">
          <Link
            href="/"
            className="inline-flex items-center rounded-xl focus-visible:outline-forest"
          >
            <TpyaBrandMark compact />
          </Link>
          <Badge variant={portalKind === "admin" ? "gold" : "forest"}>
            {portalTitle}
          </Badge>
        </div>

        <div className="space-y-2 border-b border-[#DCE7D8] bg-[#F1F8E7]/45 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Signed in as
          </p>
          <p className="truncate font-display text-base font-bold text-[#1C4425]">
            {userLabel}
          </p>
          {membershipStatus && <StatusBadge status={membershipStatus} />}
        </div>

        <nav
          aria-label={`${portalTitle} navigation`}
          className="flex-1 overflow-y-auto px-3 py-4"
        >
          {renderNavLinks(true)}
        </nav>

        <div className="border-t border-[#DCE7D8] p-3">
          {renderFooterActions()}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#DCE7D8] bg-surface/95 px-3 py-2.5 backdrop-blur-md lg:hidden">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <MobileDrawer
              title={portalTitle}
              subtitle={userLabel}
              triggerLabel={`Open ${portalTitle} menu`}
              footer={renderFooterActions()}
            >
              <div className="mb-4 space-y-2 rounded-xl border border-[#DCE7D8] bg-[#F1F8E7]/60 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Account
                </p>
                <p className="truncate font-display text-sm font-bold text-[#1C4425]">
                  {userLabel}
                </p>
                {membershipStatus && <StatusBadge status={membershipStatus} />}
              </div>
              {renderNavLinks()}
            </MobileDrawer>

            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-bold text-[#1C4425]">
                {portalTitle}
              </p>
              <p className="truncate text-xs text-muted">{userLabel}</p>
            </div>
          </div>

          {membershipStatus && (
            <div className="max-w-[44%] shrink-0 sm:max-w-none">
              <StatusBadge
                status={membershipStatus}
                className="max-w-full truncate"
              />
            </div>
          )}
        </header>

        <main
          id="main-content"
          className="min-w-0 flex-1 px-3.5 py-5 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-8 lg:py-8 lg:pb-10"
        >
          <PageTransition routeKey={pathname}>{children}</PageTransition>
        </main>
      </div>

      {/* Fixed Mobile Bottom Tab Bar */}
      {mobileTabs.length > 0 && (
        <nav
          aria-label={`${portalTitle} mobile navigation`}
          data-nowrap="true"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE7D8] bg-surface/95 px-1 pt-1 pb-[max(0.45rem,env(safe-area-inset-bottom,0px))] pl-[max(0.25rem,env(safe-area-inset-left,0px))] pr-[max(0.25rem,env(safe-area-inset-right,0px))] backdrop-blur-md lg:hidden"
        >
          <ul
            className="grid w-full gap-0.5"
            style={{
              gridTemplateColumns: `repeat(${mobileTabs.length}, minmax(0, 1fr))`,
            }}
          >
            {mobileTabs.map((tab) => {
              const active = isPortalPathActive(pathname, tab.href);
              return (
                <li key={tab.href} className="min-w-0">
                  <Link
                    href={tab.href}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "relative flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
                      active
                        ? "bg-[#E5F0D5] font-bold text-[#1C4425]"
                        : "text-muted hover:bg-[#F1F8E7] hover:text-[#1C4425]",
                    ].join(" ")}
                  >
                    {active && (
                      <motion.span
                        layoutId={`portal-mobile-tab-indicator-${portalKind}`}
                        transition={
                          reduce ? { duration: 0 } : motionTokens.spring.highlight
                        }
                        aria-hidden="true"
                        className="absolute top-0.5 h-0.5 w-6 rounded-full bg-[#1C4425]"
                      />
                    )}
                    <NavIcon name={tab.iconName} className="size-4.5 shrink-0" />
                    <span className="max-w-full truncate">{tab.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
