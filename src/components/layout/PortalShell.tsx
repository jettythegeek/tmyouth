"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import { motion } from "motion/react";
import { motionTokens, useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import {
  Highlight,
  HighlightItem,
  PageTransition,
} from "@/components/animate-ui";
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
}

export interface PortalShellProps {
  portalKind: "member" | "admin";
  userLabel: string;
  membershipStatus?: string | null;
  navItems: PortalNavItem[];
  bottomTabItems?: PortalNavItem[];
  children: React.ReactNode;
}

function isPortalPathActive(pathname: string, href: string): boolean {
  if (href === "/member" || href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PortalShell({
  portalKind,
  userLabel,
  membershipStatus = null,
  navItems,
  bottomTabItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname() ?? "/";
  const reduce = useShouldReduceMotion();
  const portalTitle = portalKind === "admin" ? "Executive Admin" : "Member Portal";
  const activeNavHref =
    navItems.find((item) => isPortalPathActive(pathname, item.href))?.href ?? null;
  const mobileTabs = (bottomTabItems && bottomTabItems.length > 0
    ? bottomTabItems
    : navItems
  ).slice(0, 5);

  const renderNavLinks = (enableHighlight = false) => {
    if (!enableHighlight) {
      return (
        <ul className="flex flex-col gap-1">
          {navItems.map((item) => {
            const active = isPortalPathActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "flex min-h-11 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-soft font-semibold text-forest-dark border-l-4 border-forest"
                      : "text-ink/85 hover:bg-soft/70 hover:text-ink",
                  ].join(" ")}
                >
                  <span className="inline-flex min-w-0 items-center gap-2.5">
                    <NavIcon name={item.iconName} className="size-4.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <Badge variant="gold" className="shrink-0">
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      );
    }

    return (
      <Highlight
        as="ul"
        hover
        mode="parent"
        controlledItems
        defaultValue={activeNavHref}
        className="rounded-xl bg-soft/85"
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
                    ? "bg-soft font-semibold text-forest-dark border-l-4 border-forest"
                    : "text-ink/85 hover:text-ink",
                ].join(" ")}
              >
                <span className="inline-flex min-w-0 items-center gap-2.5">
                  <NavIcon name={item.iconName} className="size-4.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <Badge variant="gold" className="shrink-0">
                    {item.badge}
                  </Badge>
                )}
              </Link>
            </HighlightItem>
          );
        })}
      </Highlight>
    );
  };

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink lg:flex-row">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-surface">
        <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-4">
          <Link href="/" className="inline-flex items-center rounded-xl focus-visible:outline-forest">
            <TpyaBrandMark compact />
          </Link>
          <Badge variant={portalKind === "admin" ? "gold" : "forest"}>
            {portalTitle}
          </Badge>
        </div>

        <div className="border-b border-border px-5 py-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Signed in as
          </p>
          <p className="font-display text-base font-bold text-ink truncate">
            {userLabel}
          </p>
          {membershipStatus && <StatusBadge status={membershipStatus} />}
        </div>

        <nav aria-label={`${portalTitle} navigation`} className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavLinks(true)}
        </nav>

        <div className="border-t border-border p-3">
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-medium text-muted hover:bg-soft hover:text-ink"
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>Back to Public Site</span>
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-surface/95 px-3 py-2.5 backdrop-blur-md lg:hidden">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <MobileDrawer
              title={portalTitle}
              subtitle={userLabel}
              triggerLabel={`Open ${portalTitle} menu`}
              footer={
                <Link
                  href="/"
                  className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-forest hover:bg-soft"
                >
                  <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                  <span>Back to Public Site</span>
                </Link>
              }
            >
              <div className="mb-4 rounded-xl border border-border bg-canvas p-3 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Account
                </p>
                <p className="font-display text-sm font-bold text-ink truncate">
                  {userLabel}
                </p>
                {membershipStatus && <StatusBadge status={membershipStatus} />}
              </div>
              {renderNavLinks()}
            </MobileDrawer>

            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-forest-dark truncate">
                {portalTitle}
              </p>
              <p className="text-xs text-muted truncate">{userLabel}</p>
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
          className="min-w-0 flex-1 px-3.5 py-5 sm:px-6 lg:px-8 lg:py-8 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-10"
        >
          <PageTransition routeKey={pathname}>{children}</PageTransition>
        </main>
      </div>

      {/* Fixed Mobile Bottom Tab Bar */}
      {mobileTabs.length > 0 && (
        <nav
          aria-label={`${portalTitle} mobile navigation`}
          data-nowrap="true"
          className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-md px-1 pt-1 pb-[max(0.45rem,env(safe-area-inset-bottom,0px))] pl-[max(0.25rem,env(safe-area-inset-left,0px))] pr-[max(0.25rem,env(safe-area-inset-right,0px))]"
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
                        ? "bg-soft font-bold text-forest-dark"
                        : "text-muted hover:bg-soft/60 hover:text-ink",
                    ].join(" ")}
                  >
                    {active && (
                      <motion.span
                        layoutId={`portal-mobile-tab-indicator-${portalKind}`}
                        transition={reduce ? { duration: 0 } : motionTokens.spring.highlight}
                        aria-hidden="true"
                        className="absolute top-0.5 h-0.5 w-6 rounded-full bg-forest"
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
