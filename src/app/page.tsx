import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Calendar,
  ChevronRight,
  Info,
  MapPin,
  Megaphone,
  Scale,
  ShieldCheck,
  Store,
  UserCheck,
  UserPlus,
  Users,
} from "@/components/icons";
import { Reveal } from "@/components/animate-ui";
import { PublicShell } from "@/components/layout/PublicShell";
import {
  Badge,
  SparkAccent,
  StickerBadge,
  buttonStyles,
} from "@/components/ui";
import {
  EVENT_CATEGORY_LABELS,
  formatDate,
  formatDateTime,
} from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { getSiteSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Home | Trademore Progressive Youth Association (TPYA)",
  description:
    "Your Trademore Estate, Ubani, Umuahia youth community — verified membership, opportunities, youth marketplace, and estate civic life.",
};

const HUB_TILES = [
  {
    title: "Opportunities",
    description: "Vetted jobs, scholarships, grants, and skill programmes.",
    href: "/opportunities",
    image: "/photos/card-opportunities.jpg",
    alt: "Workspace showcasing career, scholarship, and training opportunities for Trademore Estate youth",
    Icon: Briefcase,
    surfaceClass: "bg-[#FFF1EB] border-[#D64215]/15 hover:border-[#D64215]/40",
    iconClass: "bg-[#D64215] text-white",
    ctaClass: "text-[#D64215]",
  },
  {
    title: "Youth Marketplace",
    description: "Discover verified youth businesses and skilled artisans.",
    href: "/marketplace",
    image: "/photos/card-marketplace.jpg",
    alt: "Youth-owned artisan and retail storefront inside Trademore Estate",
    Icon: Store,
    surfaceClass: "bg-[#E5F0D5] border-[#1C4425]/15 hover:border-[#1C4425]/40",
    iconClass: "bg-[#1C4425] text-[#93D35C]",
    ctaClass: "text-[#1C4425]",
  },
  {
    title: "Events",
    description: "Town halls, sanitation days, sports, and estate meetups.",
    href: "/events",
    image: "/photos/card-events.jpg",
    alt: "Community youth gathering and activities in Trademore Estate, Ubani, Umuahia",
    Icon: Calendar,
    surfaceClass: "bg-[#FEF6E0] border-[#FEB835]/35 hover:border-[#FEB835]",
    iconClass: "bg-[#FEB835] text-[#1C4425]",
    ctaClass: "text-[#1C4425]",
  },
] as const;

const COMMUNITY_PILLARS = [
  {
    title: "Verified Youth ID",
    description:
      "QR-verifiable digital membership cards exclusively for Trademore Estate residents.",
    Icon: ShieldCheck,
    badgeClass: "bg-[#1C4425] text-[#93D35C]",
  },
  {
    title: "Shared Opportunities",
    description:
      "Vetted jobs, fellowships, and practical skills curated by and for members.",
    Icon: Briefcase,
    badgeClass: "bg-[#D64215] text-white",
  },
  {
    title: "Local Enterprise",
    description:
      "Trusted estate-wide visibility for youth entrepreneurs, creatives, and artisans.",
    Icon: Store,
    badgeClass: "bg-[#FEB835] text-[#1C4425]",
  },
] as const;

const PRIORITY_BADGE_VARIANT: Record<string, "danger" | "gold" | "neutral"> = {
  urgent: "danger",
  important: "gold",
  normal: "neutral",
};

export default async function HomePage() {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [shellData, settings, eventsRes, announcementsRes] = await Promise.all([
    getPublicShellData(),
    getSiteSettings(),
    supabase
      .from("events")
      .select(
        "id, slug, title, category, venue, start_at, time_tbd, venue_tbd, is_demo",
      )
      .eq("status", "published")
      .eq("visibility", "public")
      .gte("start_at", nowIso)
      .order("start_at", { ascending: true })
      .limit(3),
    supabase
      .from("announcements")
      .select("id, slug, title, excerpt, priority, published_at, is_demo")
      .eq("status", "published")
      .eq("audience", "public")
      .order("published_at", { ascending: false })
      .limit(3),
  ]);

  const events = eventsRes.data ?? [];
  const announcements = announcementsRes.data ?? [];

  const mobileQuickLinks = [
    {
      title: "Opportunities",
      subtitle: "Jobs & grants",
      href: "/opportunities",
      Icon: Briefcase,
      cardClass: "border-[#D64215]/15 bg-[#FFF1EB]",
      iconClass: "bg-[#D64215] text-white",
    },
    {
      title: "Marketplace",
      subtitle: "Youth businesses",
      href: "/marketplace",
      Icon: Store,
      cardClass: "border-[#1C4425]/15 bg-[#E5F0D5]",
      iconClass: "bg-[#1C4425] text-[#93D35C]",
    },
    {
      title: "Events",
      subtitle: "Meetings & sports",
      href: "/events",
      Icon: Calendar,
      cardClass: "border-[#FEB835]/35 bg-[#FEF6E0]",
      iconClass: "bg-[#FEB835] text-[#1C4425]",
    },
    {
      title: "Directory",
      subtitle: "Verified members",
      href: "/directory",
      Icon: Users,
      cardClass: "border-[#DCE7D8] bg-white",
      iconClass: "bg-[#1C4425] text-white",
    },
  ] as const;

  return (
    <PublicShell {...shellData}>
      {/* Mobile App-First Home */}
      <div className="space-y-4 px-3.5 py-4 md:hidden">
        <section className="flex items-center justify-between gap-3 rounded-2xl bg-[#1C4425] px-4 py-3.5 text-white shadow-xs">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#93D35C]">
              Trademore Estate · Ubani
            </p>
            <h1 className="truncate font-display text-lg font-extrabold tracking-tight text-white">
              TPYA Youth Hub
            </h1>
          </div>
          {shellData.user ? (
            <Link
              href="/member"
              className={buttonStyles({
                variant: "orange",
                size: "sm",
                pill: true,
                className: "shrink-0",
              })}
            >
              <UserCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>My Portal</span>
            </Link>
          ) : (
            <Link
              href="/join"
              className={buttonStyles({
                variant: "orange",
                size: "sm",
                pill: true,
                className: "shrink-0",
              })}
            >
              <UserPlus className="size-4 shrink-0" aria-hidden="true" />
              <span>Join TPYA</span>
            </Link>
          )}
        </section>

        {/* 2x2 Quick-Launch App Grid */}
        <section aria-label="Quick launch">
          <div className="grid grid-cols-2 gap-2.5">
            {mobileQuickLinks.map((item) => {
              const Icon = item.Icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={[
                    "flex min-w-0 items-center gap-2.5 rounded-2xl border p-3.5 transition-transform active:scale-[0.98]",
                    item.cardClass,
                  ].join(" ")}
                >
                  <span
                    className={[
                      "inline-flex size-10 shrink-0 items-center justify-center rounded-xl",
                      item.iconClass,
                    ].join(" ")}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-display text-sm font-bold text-[#1C4425]">
                      {item.title}
                    </span>
                    <span className="block truncate text-[11px] text-[#4A6158]">
                      {item.subtitle}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Mobile Live Updates */}
        <section aria-label="Live updates" className="space-y-3">
          {announcements.length > 0 && (
            <div className="rounded-2xl border border-[#1C4425]/12 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#1C4425]">
                  <Megaphone className="size-4 text-[#D64215]" aria-hidden="true" />
                  <span>Announcements</span>
                </h2>
                <Link
                  href="/announcements"
                  className="inline-flex min-h-9 items-center gap-0.5 text-xs font-semibold text-[#D64215]"
                >
                  <span>All</span>
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
              <ul className="divide-y divide-[#E2E8E1]">
                {announcements.map((item) => {
                  const badgeVariant =
                    item.priority === "urgent"
                      ? "danger"
                      : item.priority === "important"
                        ? "gold"
                        : null;
                  return (
                    <li key={item.id} className="py-2.5 first:pt-1 last:pb-1">
                      <Link
                        href={`/announcements/${item.slug}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {badgeVariant && (
                              <Badge variant={badgeVariant}>
                                {item.priority.charAt(0).toUpperCase() +
                                  item.priority.slice(1)}
                              </Badge>
                            )}
                            <span className="text-[11px] text-[#4A6158]">
                              {formatDate(item.published_at)}
                            </span>
                          </div>
                          <p className="truncate font-display text-sm font-bold text-[#1C4425]">
                            {item.title}
                          </p>
                        </div>
                        <ChevronRight
                          className="size-4 shrink-0 text-muted"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {events.length > 0 && (
            <div className="rounded-2xl border border-[#1C4425]/12 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#1C4425]">
                  <Calendar className="size-4 text-[#1C4425]" aria-hidden="true" />
                  <span>Upcoming Events</span>
                </h2>
                <Link
                  href="/events"
                  className="inline-flex min-h-9 items-center gap-0.5 text-xs font-semibold text-[#D64215]"
                >
                  <span>All</span>
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
              <ul className="divide-y divide-[#E2E8E1]">
                {events.map((evt) => (
                  <li key={evt.id} className="py-2.5 first:pt-1 last:pb-1">
                    <Link
                      href={`/events/${evt.slug}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate font-display text-sm font-bold text-[#1C4425]">
                          {evt.title}
                        </p>
                        <p className="truncate text-xs text-[#4A6158]">
                          {formatDateTime(evt.start_at, {
                            timeTbd: evt.time_tbd,
                          })}
                          {" · "}
                          {evt.venue_tbd
                            ? "Venue TBD"
                            : evt.venue || "Trademore Estate"}
                        </p>
                      </div>
                      <ChevronRight
                        className="size-4 shrink-0 text-muted"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Slim About / Constitution Link Strip */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/about"
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DCE7D8] bg-white px-3 text-xs font-semibold text-[#1C4425]"
          >
            <Info className="size-4 shrink-0 text-[#1C4425]" aria-hidden="true" />
            <span>About TPYA</span>
          </Link>
          <Link
            href="/constitution"
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DCE7D8] bg-white px-3 text-xs font-semibold text-[#1C4425]"
          >
            <Scale className="size-4 shrink-0 text-[#D64215]" aria-hidden="true" />
            <span>Constitution</span>
          </Link>
        </div>
      </div>

      {/* Desktop Editorial Home */}
      <div className="hidden md:block">
      {/* Band 1 — Full-Bleed Background Hero */}
      <section className="relative flex min-h-[420px] items-center overflow-hidden bg-[#1C4425] py-16 text-white sm:min-h-[480px] sm:py-24 lg:min-h-[540px] lg:py-28">
        <Image
          src="/photos/hero-community.jpg"
          alt=""
          aria-hidden="true"
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-[center_35%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#13311A]/80 via-[#1C4425]/72 to-[#13311A]/85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[#D64215]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#93D35C]/15 blur-3xl"
        />

        <div className="relative mx-auto w-full max-w-4xl px-4 text-center sm:px-6">
          <div className="mx-auto flex flex-col items-center space-y-6">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <StickerBadge variant="yellow" tilt="left">
                Trademore Estate · Ubani, Umuahia
              </StickerBadge>
              <SparkAccent color="lime" className="size-6" />
            </div>

            <h1 className="font-display mx-auto max-w-3xl text-balance text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              One Trusted Home for Trademore Youth to Grow, Connect &amp; Lead.
            </h1>

            <p className="mx-auto max-w-2xl text-pretty text-base leading-relaxed text-white/90 sm:text-lg">
              Verified youth membership, real opportunities, local enterprise,
              and community life across Trademore Estate, Ubani, Umuahia.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <StickerBadge
                variant="orange"
                tilt="left"
                className="bg-[#D64215] text-white shadow-md"
              >
                Youth Hub
              </StickerBadge>
              <StickerBadge variant="lime" tilt="right" className="shadow-md">
                Verified Community
              </StickerBadge>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2 — App Hub Quick-Launch */}
      <section className="bg-[#F1F8E7] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <Reveal inViewMargin="120px">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2.5">
                <StickerBadge variant="lime" tilt="left">
                  Explore the Hub
                </StickerBadge>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#1C4425] sm:text-4xl">
                  Everything in one place
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#385147] sm:text-base">
                Jump straight into verified opportunities, youth-owned businesses,
                or upcoming estate events.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {HUB_TILES.map((tile) => {
              const Icon = tile.Icon;
              return (
                <Link
                  key={tile.href}
                  href={tile.href}
                  className={[
                    "group flex min-w-0 flex-col overflow-hidden rounded-3xl border p-4 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C4425]",
                    tile.surfaceClass,
                  ].join(" ")}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-white/60">
                    <Image
                      src={tile.image}
                      alt={tile.alt}
                      fill
                      loading="lazy"
                      sizes="(min-width: 768px) 30vw, 100vw"
                      className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 px-1 pt-4 pb-1">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={[
                            "inline-flex size-9 shrink-0 items-center justify-center rounded-xl",
                            tile.iconClass,
                          ].join(" ")}
                        >
                          <Icon className="size-4.5" aria-hidden="true" />
                        </span>
                        <h3 className="font-display text-xl font-bold tracking-tight text-[#1C4425]">
                          {tile.title}
                        </h3>
                      </div>
                      <p className="text-sm leading-relaxed text-[#385147]">
                        {tile.description}
                      </p>
                    </div>

                    <span
                      className={[
                        "inline-flex items-center gap-1.5 text-sm font-bold group-hover:underline",
                        tile.ctaClass,
                      ].join(" ")}
                    >
                      <span>Open {tile.title}</span>
                      <ArrowRight
                        className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 3 — Community Story / What TPYA Does */}
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
            <Reveal inViewMargin="120px">
              <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-[#1C4425]/10 bg-[#E5F0D5]">
                  <Image
                    src="/photos/who-we-are.jpg"
                    alt="Young residents collaborating in Trademore Estate, Ubani, Umuahia"
                    fill
                    loading="lazy"
                    sizes="(min-width: 1024px) 44vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <div className="pointer-events-none absolute -top-3 left-4">
                  <StickerBadge variant="yellow" tilt="left" className="shadow-sm">
                    Built for Ubani Youth
                  </StickerBadge>
                </div>
              </div>
            </Reveal>

            <Reveal delay={80} inViewMargin="120px">
              <div className="min-w-0 space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <StickerBadge
                      variant="orange"
                      tilt="left"
                      className="bg-[#D64215] text-white"
                    >
                      What TPYA Does
                    </StickerBadge>
                    <SparkAccent color="orange" className="size-5" />
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#1C4425] sm:text-4xl">
                    Built for young residents of Trademore Estate
                  </h2>
                  <p className="text-base leading-relaxed text-[#385147]">
                    TPYA brings together students, professionals, creatives, and
                    artisans across Trademore Estate, Ubani, Umuahia for mutual
                    growth and transparent community stewardship.
                  </p>
                </div>

                <ul className="space-y-3.5">
                  {COMMUNITY_PILLARS.map((item) => {
                    const Icon = item.Icon;
                    return (
                      <li
                        key={item.title}
                        className="flex items-start gap-3.5 rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7]/70 p-4"
                      >
                        <span
                          className={[
                            "inline-flex size-10 shrink-0 items-center justify-center rounded-xl",
                            item.badgeClass,
                          ].join(" ")}
                        >
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-bold text-[#1C4425]">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 text-sm leading-relaxed text-[#385147]">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="pt-1">
                  <Link
                    href="/about"
                    className={buttonStyles({
                      variant: "outline",
                      pill: true,
                      className:
                        "w-full border-[#1C4425]/25 px-6 text-[#1C4425] hover:bg-[#E5F0D5] sm:w-auto",
                    })}
                  >
                    <span>Read our story &amp; pillars</span>
                    <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Band 4 — What's Happening Now */}
      <section className="bg-[#FFF7F2] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <StickerBadge
                  variant="orange"
                  tilt="left"
                  className="bg-[#D64215] text-white"
                >
                  Live Updates
                </StickerBadge>
                <SparkAccent color="yellow" className="size-5" />
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#1C4425] sm:text-4xl">
                What’s happening now
              </h2>
            </div>

            {settings.show_verified_impact_stats && (
              <p className="rounded-2xl border border-[#1C4425]/15 bg-white px-4 py-2.5 text-xs font-medium text-[#385147]">
                Verified community impact metrics are published upon leadership
                review.
              </p>
            )}
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Upcoming Events */}
            <div className="flex min-w-0 flex-col rounded-3xl border border-[#1C4425]/10 bg-white p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF6E0] text-[#1C4425]">
                    <Calendar className="size-4.5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#1C4425]">
                    Upcoming events
                  </h3>
                </div>
                <Link
                  href="/events"
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-[#D64215] underline-offset-4 hover:underline"
                >
                  <span>See all</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>

              {events.length > 0 ? (
                <ul className="divide-y divide-[#E2E8E1]">
                  {events.map((evt) => (
                    <li key={evt.id} className="py-4 first:pt-1 last:pb-1">
                      <article className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="gold">
                            {EVENT_CATEGORY_LABELS[evt.category] ??
                              evt.category}
                          </Badge>
                          {evt.is_demo && <Badge variant="warning">Sample</Badge>}
                        </div>
                        <h4 className="font-display text-base font-bold text-[#1C4425] sm:text-lg">
                          <Link
                            href={`/events/${evt.slug}`}
                            className="inline-flex min-h-11 items-center py-1 underline-offset-4 hover:underline"
                          >
                            {evt.title}
                          </Link>
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#4A6158]">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="size-4 shrink-0" aria-hidden="true" />
                            <span>
                              {formatDateTime(evt.start_at, {
                                timeTbd: evt.time_tbd,
                              })}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-4 shrink-0" aria-hidden="true" />
                            <span>
                              {evt.venue_tbd
                                ? "Venue TBD"
                                : evt.venue || "Trademore Estate, Ubani, Umuahia"}
                            </span>
                          </span>
                        </div>
                      </article>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-2xl bg-[#F1F8E7]/70 p-6 text-center sm:flex-row sm:text-left">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border border-[#1C4425]/10 bg-white">
                    <Image
                      src="/illustrations/hub-events.jpg"
                      alt=""
                      fill
                      loading="lazy"
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="font-display text-base font-bold text-[#1C4425]">
                      No upcoming events right now
                    </p>
                    <p className="text-sm text-[#4A6158]">
                      Browse past community gatherings or check back soon for new
                      Ubani estate dates.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Latest Announcements */}
            <div className="flex min-w-0 flex-col rounded-3xl border border-[#1C4425]/10 bg-white p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#D64215]">
                    <Megaphone className="size-4.5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#1C4425]">
                    Latest announcements
                  </h3>
                </div>
                <Link
                  href="/announcements"
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-[#D64215] underline-offset-4 hover:underline"
                >
                  <span>See all</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>

              {announcements.length > 0 ? (
                <ul className="divide-y divide-[#E2E8E1]">
                  {announcements.map((item) => (
                    <li key={item.id} className="py-4 first:pt-1 last:pb-1">
                      <article className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant={
                                PRIORITY_BADGE_VARIANT[item.priority] ??
                                "neutral"
                              }
                            >
                              {item.priority.charAt(0).toUpperCase() +
                                item.priority.slice(1)}
                            </Badge>
                            {item.is_demo && (
                              <Badge variant="warning">Sample</Badge>
                            )}
                          </div>
                          <span className="text-xs text-[#4A6158]">
                            {formatDate(item.published_at)}
                          </span>
                        </div>
                        <h4 className="font-display text-base font-bold text-[#1C4425] sm:text-lg">
                          <Link
                            href={`/announcements/${item.slug}`}
                            className="inline-flex min-h-11 items-center py-1 underline-offset-4 hover:underline"
                          >
                            {item.title}
                          </Link>
                        </h4>
                        {item.excerpt && (
                          <p className="line-clamp-2 text-sm leading-relaxed text-[#4A6158]">
                            {item.excerpt}
                          </p>
                        )}
                      </article>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-2xl bg-[#FFF1EB]/70 p-6 text-center sm:flex-row sm:text-left">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border border-[#1C4425]/10 bg-white">
                    <Image
                      src="/illustrations/hub-announcements.jpg"
                      alt=""
                      fill
                      loading="lazy"
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="font-display text-base font-bold text-[#1C4425]">
                      Notice board is up to date
                    </p>
                    <p className="text-sm text-[#4A6158]">
                      Official TPYA notices and general assembly updates will
                      appear here as soon as published.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Band 5 — Join / CTA Band */}
      <section className="bg-[#1C4425] py-12 text-white sm:py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid items-center gap-8 rounded-3xl border border-white/15 bg-white/5 p-6 sm:p-10 lg:grid-cols-[1fr_240px]">
            <div className="min-w-0 space-y-5">
              <div className="flex items-center gap-2.5">
                <StickerBadge variant="lime" tilt="left">
                  Be Part of It
                </StickerBadge>
                <SparkAccent color="yellow" className="size-6" />
              </div>

              <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Ready to join Trademore’s youth hub?
              </h2>

              <p className="max-w-xl text-base leading-relaxed text-white/85">
                Create your account in seconds, get verified as a Trademore
                Estate, Ubani, Umuahia resident, and unlock your digital youth ID.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <Link
                  href="/join"
                  className={buttonStyles({
                    variant: "orange",
                    size: "lg",
                    pill: true,
                    className:
                      "w-full !bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] px-7 sm:w-auto",
                  })}
                >
                  <span>Become a Member</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>

                <Link
                  href="/constitution"
                  className={buttonStyles({
                    variant: "lime",
                    size: "lg",
                    pill: true,
                    className:
                      "w-full !bg-[#93D35C] !text-[#1C4425] hover:!bg-[#82C44B] px-6 sm:w-auto",
                  })}
                >
                  <span>Explore Constitution</span>
                </Link>
              </div>
            </div>

            <div className="relative mx-auto aspect-square w-48 overflow-hidden rounded-3xl border-2 border-white/15 bg-[#F1F8E7] sm:w-56 lg:w-full">
              <Image
                src="/illustrations/spot-connect.jpg"
                alt="Illustration of Trademore Estate youth connecting together"
                fill
                loading="lazy"
                sizes="240px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>
      </div>
    </PublicShell>
  );
}
