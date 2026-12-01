"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Calendar,
  Home,
  Info,
  LogIn,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Scale,
  ShieldCheck,
  Store,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "@/components/icons";
import { MobileDrawer } from "./MobileDrawer";
import { TpyaBrandMark } from "./TpyaBrandMark";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { buttonStyles } from "../ui/button-styles";
import {
  PageTransition,
  ReadingProgressBar,
} from "@/components/animate-ui";
import { motion } from "motion/react";
import { motionTokens, useShouldReduceMotion } from "@animate-ui/react/utils/motion";

export interface PublicShellUser {
  id: string;
  fullName?: string;
  isOfficer?: boolean;
}

export interface PublicShellProps {
  user?: PublicShellUser | null;
  officialEmail?: string | null;
  officialPhone?: string | null;
  officeAddress?: string | null;
  demoMode?: boolean;
  children: React.ReactNode;
}

const DEFAULT_OFFICE_ADDRESS = "Trademore Estate, Ubani, Umuahia, Abia State";

const DESKTOP_LINKS = [
  { href: "/about", label: "About" },
  { href: "/directory", label: "Members" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/events", label: "Events" },
  { href: "/announcements", label: "Announcements" },
];

const DRAWER_LINKS = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/about", label: "About", Icon: Info },
  { href: "/directory", label: "Member Directory", Icon: Users },
  { href: "/opportunities", label: "Opportunities", Icon: Briefcase },
  { href: "/marketplace", label: "Marketplace", Icon: Store },
  { href: "/events", label: "Events", Icon: Calendar },
  { href: "/announcements", label: "Announcements", Icon: Megaphone },
  { href: "/constitution", label: "Constitution", Icon: Scale },
  { href: "/contact", label: "Contact", Icon: Mail },
];

const FOOTER_EXPLORE_LINKS = [
  { href: "/about", label: "About TPYA" },
  { href: "/directory", label: "Member Directory" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/events", label: "Events" },
];

const FOOTER_GOVERNANCE_LINKS = [
  { href: "/announcements", label: "Announcements" },
  { href: "/constitution", label: "Constitution" },
  { href: "/join", label: "Join TPYA" },
  { href: "/contact", label: "Contact" },
];

function isPathActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PublicShell({
  user = null,
  officialEmail = null,
  officialPhone = null,
  officeAddress = null,
  demoMode = false,
  children,
}: PublicShellProps) {
  const pathname = usePathname() ?? "/";
  const reduce = useShouldReduceMotion();
  const [demoDismissed, setDemoDismissed] = React.useState(false);

  const resolvedAddress =
    officeAddress && officeAddress.trim().length > 0
      ? officeAddress.trim()
      : DEFAULT_OFFICE_ADDRESS;

  const mobileTabs = [
    { href: "/", label: "Home", Icon: Home },
    { href: "/opportunities", label: "Opps", Icon: Briefcase },
    { href: "/marketplace", label: "Market", Icon: Store },
    { href: "/events", label: "Events", Icon: Calendar },
    user
      ? { href: "/member", label: "Portal", Icon: UserCheck }
      : { href: "/join", label: "Join", Icon: UserPlus },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      {demoMode && !demoDismissed && (
        <div
          role="region"
          aria-label="Preview environment notice"
          className="border-b border-white/10 bg-[#13311A] px-3 py-1.5 text-xs text-dark-muted sm:px-6"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
            <p className="inline-flex min-w-0 items-center gap-2 truncate">
              <span className="inline-flex shrink-0 items-center rounded-full bg-[#E85222] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Preview
              </span>
              <span className="truncate">
                Sample community records are shown alongside verified TPYA data.
              </span>
            </p>
            <button
              type="button"
              onClick={() => setDemoDismissed(true)}
              aria-label="Dismiss preview notice"
              className="inline-flex size-11 min-h-11 min-w-11 -mr-1.5 shrink-0 items-center justify-center rounded-full text-dark-muted transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-white/12 bg-[#1C4425]/96 text-white shadow-[0_6px_24px_-12px_rgba(19,49,26,0.55)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center rounded-xl pr-2 focus-visible:outline-2 focus-visible:outline-white"
          >
            <TpyaBrandMark inverted />
          </Link>

          <nav
            aria-label="Primary navigation"
            data-nowrap="true"
            className="hidden lg:flex lg:flex-nowrap lg:items-center lg:gap-1"
          >
            {DESKTOP_LINKS.map((item) => {
              const active = isPathActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "relative inline-flex min-h-10 shrink-0 items-center rounded-full px-3 py-2 text-[13px] xl:px-3.5 xl:text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-white",
                    active
                      ? "bg-white/15 font-semibold text-white"
                      : "font-medium text-white/85 hover:bg-white/10 hover:text-white",
                  ].join(" ")}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3.5 bottom-1 h-0.5 rounded-full bg-[#93D35C]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="hidden shrink-0 lg:flex lg:flex-nowrap lg:items-center lg:gap-2">
            {user ? (
              <>
                {user.isOfficer && (
                  <Link
                    href="/admin"
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <ShieldCheck className="size-4 shrink-0 text-[#93D35C]" aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                )}
                <Link
                  href="/member"
                  className={buttonStyles({
                    variant: "orange",
                    size: "sm",
                    pill: true,
                    className: "whitespace-nowrap shrink-0 focus-visible:outline-white",
                  })}
                >
                  <UserCheck className="size-4 shrink-0" aria-hidden="true" />
                  <span>My Portal</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/join"
                  className={buttonStyles({
                    variant: "orange",
                    size: "sm",
                    pill: true,
                    className: "whitespace-nowrap shrink-0 focus-visible:outline-white",
                  })}
                >
                  Join TPYA
                </Link>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            {user ? (
              <Link
                href="/member"
                className={buttonStyles({
                  variant: "orange",
                  size: "sm",
                  pill: true,
                  className: "px-3.5 text-xs whitespace-nowrap shrink-0 focus-visible:outline-white",
                })}
              >
                <UserCheck className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Portal</span>
              </Link>
            ) : (
              <Link
                href="/join"
                className={buttonStyles({
                  variant: "orange",
                  size: "sm",
                  pill: true,
                  className: "px-3.5 text-xs whitespace-nowrap shrink-0 focus-visible:outline-white",
                })}
              >
                <span>Join TPYA</span>
              </Link>
            )}

            <MobileDrawer
              title="TPYA Navigation"
              subtitle="Trademore Progressive Youth Association"
              triggerLabel="Open navigation menu"
              triggerClassName="border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-white"
              footer={
                <div className="flex flex-col gap-2">
                  {user ? (
                    <>
                      <Link
                        href="/member"
                        className={buttonStyles({ variant: "orange", pill: true, fullWidth: true })}
                      >
                        <UserCheck className="size-4" aria-hidden="true" />
                        <span>My Member Portal</span>
                      </Link>
                      {user.isOfficer && (
                        <Link
                          href="/admin"
                          className={buttonStyles({ variant: "outline", pill: true, fullWidth: true })}
                        >
                          <ShieldCheck className="size-4" aria-hidden="true" />
                          <span>Executive Admin Console</span>
                        </Link>
                      )}
                    </>
                  ) : (
                    <>
                      <Link
                        href="/join"
                        className={buttonStyles({ variant: "orange", pill: true, fullWidth: true })}
                      >
                        <UserPlus className="size-4" aria-hidden="true" />
                        <span>Join TPYA</span>
                      </Link>
                      <Link
                        href="/login"
                        className={buttonStyles({ variant: "outline", pill: true, fullWidth: true })}
                      >
                        <LogIn className="size-4" aria-hidden="true" />
                        <span>Sign In</span>
                      </Link>
                    </>
                  )}
                </div>
              }
            >
              <ul className="flex flex-col gap-1">
                {DRAWER_LINKS.map((item) => {
                  const active = isPathActive(pathname, item.href);
                  const Icon = item.Icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={[
                          "flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-base transition-colors",
                          active
                            ? "bg-[#FFF1EB] font-semibold text-[#B5340E]"
                            : "font-medium text-ink hover:bg-soft/70",
                        ].join(" ")}
                      >
                        <Icon
                          className={[
                            "size-4.5 shrink-0",
                            active ? "text-[#D64215]" : "text-muted",
                          ].join(" ")}
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </MobileDrawer>
          </div>
        </div>
        <ReadingProgressBar />
      </header>

      <main id="main-content" className="min-w-0 flex-1">
        <PageTransition routeKey={pathname}>{children}</PageTransition>
      </main>

      <footer className="bg-[#13311A] text-white pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-0">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
          <div className="grid gap-8 md:grid-cols-12 lg:gap-10">
            <div className="space-y-3.5 md:col-span-5">
              <TpyaBrandMark inverted />
              <p className="max-w-sm text-sm leading-relaxed text-dark-muted">
                Connecting and empowering progressive youth across Trademore Estate, Ubani, Umuahia through verified membership, enterprise, and civic leadership.
              </p>
              <InstallAppButton label="Install TPYA App (Offline Ready)" />
            </div>

            <div className="space-y-3 md:col-span-4">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-dark-muted">
                Explore &amp; Governance
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                <ul className="flex flex-col gap-1">
                  {FOOTER_EXPLORE_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-flex min-h-11 sm:min-h-9 items-center text-white/85 transition-colors hover:text-[#93D35C] hover:underline focus-visible:outline-2 focus-visible:outline-white"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <ul className="flex flex-col gap-1">
                  {FOOTER_GOVERNANCE_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-flex min-h-11 sm:min-h-9 items-center text-white/85 transition-colors hover:text-[#93D35C] hover:underline focus-visible:outline-2 focus-visible:outline-white"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-3 md:col-span-3">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-dark-muted">
                Secretariat &amp; Contact
              </p>
              <ul className="space-y-2.5 text-sm text-white/90">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-[#93D35C]" aria-hidden="true" />
                  <span>{resolvedAddress}</span>
                </li>
                {officialEmail && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="size-4 shrink-0 text-[#FEB835]" aria-hidden="true" />
                    <a
                      href={`mailto:${officialEmail}`}
                      className="inline-flex min-h-11 sm:min-h-9 items-center break-all hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white"
                    >
                      {officialEmail}
                    </a>
                  </li>
                )}
                {officialPhone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="size-4 shrink-0 text-[#FEB835]" aria-hidden="true" />
                    <a
                      href={`tel:${officialPhone}`}
                      className="inline-flex min-h-11 sm:min-h-9 items-center hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white"
                    >
                      {officialPhone}
                    </a>
                  </li>
                )}
                {!officialEmail && !officialPhone && (
                  <li>
                    <Link
                      href="/contact"
                      className="inline-flex min-h-11 sm:min-h-9 items-center font-medium text-white underline decoration-[#E85222] underline-offset-4 hover:text-[#FEB835] focus-visible:outline-2 focus-visible:outline-white"
                    >
                      Message the TPYA Secretariat
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-4 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2.5 text-center text-xs text-dark-muted sm:flex-row sm:text-left">
            <p>
              © {new Date().getFullYear()} Trademore Progressive Youth Association (TPYA). Ubani, Umuahia.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link
                href="/terms"
                className="inline-flex min-h-11 sm:min-h-9 items-center hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white"
              >
                Terms &amp; Conditions
              </Link>
              <Link
                href="/privacy"
                className="inline-flex min-h-11 sm:min-h-9 items-center hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white"
              >
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Mobile bottom navigation"
        data-nowrap="true"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 shadow-[0_-8px_24px_-12px_rgba(19,49,26,0.18)] backdrop-blur-md px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom,0px))] pl-[max(0.25rem,env(safe-area-inset-left,0px))] pr-[max(0.25rem,env(safe-area-inset-right,0px))]"
      >
        <ul className="grid w-full grid-cols-5 gap-1">
          {mobileTabs.map((tab) => {
            const active = isPathActive(pathname, tab.href);
            const Icon = tab.Icon;
            return (
              <li key={tab.href} className="min-w-0">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "relative flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] transition-colors",
                    active
                      ? "bg-[#FFF1EB] font-semibold text-[#B5340E]"
                      : "font-medium text-muted hover:bg-soft/60 hover:text-ink",
                  ].join(" ")}
                >
                  {active && (
                    <motion.span
                      layoutId="public-mobile-tab-indicator"
                      transition={reduce ? { duration: 0 } : motionTokens.spring.highlight}
                      aria-hidden="true"
                      className="absolute top-0.5 h-1 w-7 rounded-full bg-gradient-to-r from-[#D64215] to-[#E85222]"
                    />
                  )}
                  <Icon
                    className={[
                      "size-4.5 shrink-0",
                      active ? "text-[#D64215]" : "",
                    ].join(" ")}
                    aria-hidden="true"
                  />
                  <span className="max-w-full truncate">{tab.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
