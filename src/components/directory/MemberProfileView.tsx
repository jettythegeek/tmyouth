"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Globe,
  HeartHandshake,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  User,
  Users,
} from "@/components/icons";
import {
  Badge,
  Breadcrumbs,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";
import {
  ACADEMIC_LEVEL_LABELS,
  BUSINESS_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_LABELS,
  formatDate,
  formatNgn,
  toWhatsAppUrl,
} from "@/lib/format";
import {
  EMPLOYMENT_STATUS_LABELS,
  getMemberInitials,
  getSocialHostLabel,
  toSafeHttpUrl,
  toSafeTelHref,
  type DirectorySkill,
  type MemberProfileBusiness,
  type MemberProfileDetail,
  type MemberProfileListing,
} from "@/lib/directory";
import { ShareProfileButton } from "./ShareProfileButton";

type ProfileTabKey = "overview" | "about" | "businesses" | "catalogue";

const AVAILABILITY_META: Record<
  string,
  { label: string; variant: "success" | "warning" | "danger" | "info" }
> = {
  available: { label: "Available", variant: "success" },
  limited: { label: "Limited Stock", variant: "warning" },
  out_of_stock: { label: "Out of Stock", variant: "danger" },
  by_order: { label: "Made to Order", variant: "info" },
};

export interface MemberProfileViewProps {
  detail: MemberProfileDetail;
  directoryHref: "/directory" | "/member/directory";
  variant: "public" | "portal";
}

function groupSkillsByCategory(
  skills: DirectorySkill[],
): Array<[string, DirectorySkill[]]> {
  const map = new Map<string, DirectorySkill[]>();
  for (const skill of skills) {
    const cat = skill.category?.trim() || "General";
    const list = map.get(cat) ?? [];
    list.push(skill);
    map.set(cat, list);
  }
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
}

function BusinessCard({
  business,
  isOwnProfile,
}: {
  business: MemberProfileBusiness;
  isOwnProfile: boolean;
}) {
  const categoryLabel =
    BUSINESS_CATEGORY_LABELS[business.category] ?? business.category;
  const telHref = business.contact_consent_given
    ? toSafeTelHref(business.public_phone)
    : null;
  const whatsappUrl = business.contact_consent_given
    ? toWhatsAppUrl(
        business.public_whatsapp,
        `Hello ${business.name}, I found your business on the TPYA Member Directory.`,
      )
    : null;
  const emailHref =
    business.contact_consent_given && business.public_email?.trim()
      ? `mailto:${business.public_email.trim()}`
      : null;
  const websiteUrl = business.contact_consent_given
    ? toSafeHttpUrl(business.website_url)
    : null;

  return (
    <Card className="overflow-hidden rounded-2xl border-[#1C4425]/12">
      <div className="relative h-36 w-full border-b border-border bg-soft sm:h-44">
        {business.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={business.cover_url}
            alt={`${business.name} banner`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-soft via-[#e4eee2] to-[#d2e3d0]">
            <Store className="size-12 text-forest/25" aria-hidden="true" />
          </div>
        )}

        <div className="absolute -bottom-5 left-4 flex size-14 items-center justify-center overflow-hidden rounded-2xl border-2 border-surface bg-surface shadow-sm sm:left-5 sm:size-16">
          {business.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={business.logo_url}
              alt={`${business.name} logo`}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            <span className="font-display text-lg font-bold text-forest">
              {business.name.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
      </div>

      <CardHeader className="space-y-2 pt-8 sm:pt-9">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="info">{categoryLabel}</Badge>
          {business.is_featured && (
            <Badge variant="gold">
              <Sparkles className="size-3" aria-hidden="true" />
              <span>Featured</span>
            </Badge>
          )}
          {business.avgRating && (
            <Badge variant="neutral">
              <Star
                className="size-3 fill-gold text-gold"
                aria-hidden="true"
              />
              <span>
                {business.avgRating} ({business.reviewCount})
              </span>
            </Badge>
          )}
        </div>

        <CardTitle className="text-lg sm:text-xl">
          <Link
            href={`/marketplace/${business.slug}`}
            className="text-ink transition-colors hover:text-forest hover:underline"
          >
            {business.name}
          </Link>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 pt-2">
        <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">
          {business.description}
        </p>

        <dl className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-canvas/70 p-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 items-start gap-2">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-forest"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Service Area
              </dt>
              <dd className="break-words text-xs font-medium text-ink sm:text-sm">
                {business.service_area || "Trademore Estate & environs"}
              </dd>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-2">
            <Clock
              className="mt-0.5 size-4 shrink-0 text-forest"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Opening Hours
              </dt>
              <dd className="break-words text-xs font-medium text-ink sm:text-sm">
                {business.opening_hours || "Contact business to confirm hours"}
              </dd>
            </div>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            href={`/marketplace/${business.slug}`}
            className={buttonStyles({ variant: "primary", size: "sm" })}
          >
            <Store className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              Open Storefront
              {business.listingCount > 0 ? ` (${business.listingCount})` : ""}
            </span>
          </Link>

          {!isOwnProfile && whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              <MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          )}

          {!isOwnProfile && telHref && (
            <a
              href={telHref}
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              <Phone className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Call</span>
            </a>
          )}

          {!isOwnProfile && emailHref && (
            <a
              href={emailHref}
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              <Mail className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Email</span>
            </a>
          )}

          {websiteUrl && (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              <Globe className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Website</span>
              <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ListingCard({
  item,
  isOwnProfile,
}: {
  item: MemberProfileListing;
  isOwnProfile: boolean;
}) {
  const avail = AVAILABILITY_META[item.availability] ?? {
    label: item.availability,
    variant: "neutral" as const,
  };
  const displayPrice =
    item.price_on_request || item.price_ngn === null
      ? "Price on request"
      : formatNgn(item.price_ngn);

  return (
    <Card className="flex h-full flex-col overflow-hidden rounded-2xl border-[#1C4425]/12">
      {item.images[0] ? (
        <div className="h-44 w-full border-b border-border bg-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.images[0]}
            alt={item.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex h-32 w-full items-center justify-center border-b border-border bg-gradient-to-br from-soft to-[#e2eed9]">
          <Package className="size-10 text-forest/30" aria-hidden="true" />
        </div>
      )}

      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={avail.variant}>{avail.label}</Badge>
            {item.category && <Badge variant="neutral">{item.category}</Badge>}
          </div>
          <span className="font-display text-sm font-bold text-forest sm:text-base">
            {displayPrice}
          </span>
        </div>
        <CardTitle className="mt-1.5 text-base sm:text-lg">
          {item.title}
        </CardTitle>
        {item.businessSlug && (
          <CardDescription className="text-xs">
            Offered by{" "}
            <Link
              href={`/marketplace/${item.businessSlug}`}
              className="font-semibold text-forest hover:underline"
            >
              {item.businessName}
            </Link>
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-3 pt-2">
        {item.description ? (
          <p className="line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-muted">
            {item.description}
          </p>
        ) : (
          <p className="text-xs text-muted">
            Contact the business storefront for full specifications and pricing.
          </p>
        )}

        {item.businessSlug && (
          <div className="pt-1">
            <Link
              href={
                isOwnProfile
                  ? `/marketplace/${item.businessSlug}`
                  : `/marketplace/${item.businessSlug}?item=${item.id}#message-seller`
              }
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              <MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{isOwnProfile ? "View Listing" : "Enquire to Buy"}</span>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MemberProfileView({
  detail,
  directoryHref,
  variant,
}: MemberProfileViewProps) {
  const {
    profile,
    skills,
    businesses,
    listings,
    officerTerms,
    opportunities,
    isOwnProfile,
  } = detail;

  const [activeTab, setActiveTab] = React.useState<ProfileTabKey>("overview");
  const tablistRef = React.useRef<HTMLDivElement | null>(null);
  const tabRefs = React.useRef<Record<ProfileTabKey, HTMLButtonElement | null>>({
    overview: null,
    about: null,
    businesses: null,
    catalogue: null,
  });
  const panelRefs = React.useRef<Record<ProfileTabKey, HTMLDivElement | null>>({
    overview: null,
    about: null,
    businesses: null,
    catalogue: null,
  });

  const tabs: Array<{
    key: ProfileTabKey;
    label: string;
    count?: number;
  }> = React.useMemo(
    () => [
      { key: "overview", label: "Overview" },
      { key: "about", label: "About" },
      {
        key: "businesses",
        label: "Businesses",
        count: businesses.length > 0 ? businesses.length : undefined,
      },
      {
        key: "catalogue",
        label: "Products & Services",
        count: listings.length > 0 ? listings.length : undefined,
      },
    ],
    [businesses.length, listings.length],
  );

  // Sync hidden="until-found" find-in-page matches with React active tab state
  React.useEffect(() => {
    const cleanups: Array<() => void> = [];
    for (const tab of tabs) {
      const panel = panelRefs.current[tab.key];
      if (!panel) continue;
      const handleBeforeMatch = () => {
        setActiveTab(tab.key);
      };
      panel.addEventListener("beforematch", handleBeforeMatch);
      cleanups.push(() =>
        panel.removeEventListener("beforematch", handleBeforeMatch),
      );
    }
    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [tabs]);

  // IntersectionObserver edge-fade fallback for browsers without scroll-driven animations
  React.useEffect(() => {
    const scroller = tablistRef.current;
    if (!scroller || typeof CSS === "undefined") return;
    if (CSS.supports("animation-timeline", "scroll(self inline)")) return;

    const first = scroller.firstElementChild;
    const last = scroller.lastElementChild;
    if (!first || !last) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) {
          scroller.classList.toggle(
            target === first ? "more-start" : "more-end",
            intersectionRatio < 1,
          );
        }
      },
      { root: scroller, threshold: 1, rootMargin: "1px" },
    );

    observer.observe(first);
    observer.observe(last);
    return () => observer.disconnect();
  }, []);

  const selectTab = React.useCallback((nextKey: ProfileTabKey) => {
    setActiveTab(nextKey);
    const btn = tabRefs.current[nextKey];
    if (btn) {
      btn.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        container: "nearest",
      } as ScrollIntoViewOptions);
    }
  }, []);

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let targetIdx: number | null = null;
    if (event.key === "ArrowRight") {
      targetIdx = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      targetIdx = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      targetIdx = 0;
    } else if (event.key === "End") {
      targetIdx = tabs.length - 1;
    }

    if (targetIdx !== null) {
      event.preventDefault();
      const targetTab = tabs[targetIdx];
      selectTab(targetTab.key);
      tabRefs.current[targetTab.key]?.focus();
    }
  }

  const fullName = profile.full_name?.trim() || "TPYA Member";
  const initials = getMemberInitials(fullName);
  const currentOfficer = officerTerms.find((term) => term.is_current) ?? null;
  const socialUrl = toSafeHttpUrl(profile.social_link);
  const groupedSkills = React.useMemo(
    () => groupSkillsByCategory(skills),
    [skills],
  );
  const academicLabel = profile.academic_level
    ? (ACADEMIC_LEVEL_LABELS[profile.academic_level] ?? profile.academic_level)
    : null;
  const employmentLabel = profile.employment_status
    ? (EMPLOYMENT_STATUS_LABELS[profile.employment_status] ??
      profile.employment_status)
    : null;

  const hasBusinessesOrCatalogue =
    businesses.length > 0 || listings.length > 0 || profile.owns_business;
  const hasCommunityActivity =
    officerTerms.length > 0 || opportunities.length > 0;

  const breadcrumbs =
    variant === "portal"
      ? [
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Directory", href: "/member/directory" },
          { label: fullName },
        ]
      : [
          { label: "Home", href: "/" },
          { label: "Members", href: "/directory" },
          { label: fullName },
        ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs items={breadcrumbs} />
        <Link
          href={directoryHref}
          className={buttonStyles({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          <span>Back to Directory</span>
        </Link>
      </div>

      {isOwnProfile && !profile.directory_opt_in && (
        <ToastBanner
          variant="info"
          title="Private Profile Preview"
          message="Only you can see this page right now because you have not opted in to the Member Directory."
          action={
            <Link
              href="/member/settings"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Manage Directory Privacy
            </Link>
          }
        />
      )}

      {/* Facebook-style Profile Header Card */}
      <Card className="overflow-hidden rounded-3xl border-[#1C4425]/14 bg-surface shadow-sm">
        {/* Scenic Cover Banner */}
        <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-[#13311A] via-[#1C4425] to-[#23542F] sm:h-52">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 right-8 h-56 w-56 rounded-full bg-[#93D35C]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-[#D64215]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />

          <div className="relative flex h-full items-start justify-between p-4 sm:p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              <MapPin className="size-3.5 text-[#93D35C]" aria-hidden="true" />
              <span>Trademore Estate, Ubani</span>
            </span>

            {currentOfficer && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FEB835]/40 bg-[#FEB835]/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                <Award className="size-3.5 text-[#FEB835]" aria-hidden="true" />
                <span>{currentOfficer.position_title}</span>
              </span>
            )}
          </div>
        </div>

        {/* Avatar, Identity, and Actions Row */}
        <div className="px-4 pt-0 pb-4 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              {/* Overlapping Profile Picture */}
              <div className="relative -mt-14 size-28 shrink-0 sm:-mt-16 sm:size-36">
                <div className="flex size-full items-center justify-center overflow-hidden rounded-full border-4 border-surface bg-[#F1F8E7] font-display text-3xl font-extrabold text-[#1C4425] shadow-md sm:text-4xl">
                  {profile.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt={fullName}
                      className="size-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                {profile.membership_status === "verified" && (
                  <span
                    title="Verified TPYA member"
                    className="absolute right-1 bottom-1 flex size-8 items-center justify-center rounded-full border-2 border-surface bg-[#1C4425] text-white shadow-sm"
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    <span className="sr-only">Verified TPYA member</span>
                  </span>
                )}
              </div>

              {/* Name & Quick Summary */}
              <div className="min-w-0 space-y-1.5 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                    {fullName}
                  </h1>
                  {profile.membership_status === "verified" && (
                    <Badge variant="success">
                      <ShieldCheck className="size-3.5" aria-hidden="true" />
                      <span>Verified Member</span>
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                  {profile.username && (
                    <span className="font-semibold text-ink/80">
                      @{profile.username}
                    </span>
                  )}
                  {profile.username &&
                    (profile.occupation || profile.industry) && (
                      <span aria-hidden="true">·</span>
                    )}
                  {(profile.occupation || profile.industry) && (
                    <span>
                      {[profile.occupation, profile.industry]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs font-medium text-muted">
                  <span>Joined {formatDate(profile.created_at)}</span>
                  {skills.length > 0 && (
                    <span>
                      · <strong className="text-ink">{skills.length}</strong>{" "}
                      {skills.length === 1 ? "Skill" : "Skills"}
                    </span>
                  )}
                  {businesses.length > 0 && (
                    <span>
                      ·{" "}
                      <strong className="text-ink">{businesses.length}</strong>{" "}
                      {businesses.length === 1 ? "Business" : "Businesses"}
                    </span>
                  )}
                  {listings.length > 0 && (
                    <span>
                      · <strong className="text-ink">{listings.length}</strong>{" "}
                      {listings.length === 1
                        ? "Product / Service"
                        : "Products & Services"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Profile Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {isOwnProfile ? (
                <>
                  <Link
                    href="/member/profile"
                    className={buttonStyles({ variant: "primary", size: "sm" })}
                  >
                    <User className="size-4 shrink-0" aria-hidden="true" />
                    <span>Edit Profile</span>
                  </Link>
                  <Link
                    href="/member/settings"
                    className={buttonStyles({ variant: "outline", size: "sm" })}
                  >
                    <Settings className="size-4 shrink-0" aria-hidden="true" />
                    <span>Privacy</span>
                  </Link>
                </>
              ) : (
                <>
                  {businesses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => selectTab("businesses")}
                      className={buttonStyles({
                        variant: "primary",
                        size: "sm",
                      })}
                    >
                      <Store className="size-4 shrink-0" aria-hidden="true" />
                      <span>
                        View {businesses.length === 1 ? "Business" : "Businesses"}
                      </span>
                    </button>
                  )}
                  {socialUrl && (
                    <a
                      href={socialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonStyles({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      <Globe className="size-4 shrink-0" aria-hidden="true" />
                      <span>{getSocialHostLabel(socialUrl)}</span>
                      <ExternalLink
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </>
              )}
              <ShareProfileButton memberName={fullName} size="sm" />
            </div>
          </div>
        </div>

        {/* Facebook-style Profile Navigation Tablist */}
        <div className="border-t border-border px-2 sm:px-6">
          <div
            ref={tablistRef}
            role="tablist"
            aria-label={`${fullName} profile sections`}
            className="tpya-profile-tablist"
            {...({ focusgroup: "tablist nomemory" } as Record<string, string>)}
          >
            {tabs.map((tab, idx) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[tab.key] = el;
                  }}
                  id={`profile-tab-${tab.key}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => selectTab(tab.key)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className="tpya-profile-tab"
                  {...(isSelected
                    ? ({ focusgroupstart: "" } as Record<string, string>)
                    : {})}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-soft px-1.5 py-0.5 text-xs font-semibold text-forest">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Profile Tab Panels (no padding/border/bg on panel elements so hidden="until-found" leaves zero empty strips) */}
      <div className="tpya-profile-panels">
        {/* TAB 1: OVERVIEW (Facebook 2-column Intro + Showcase layout) */}
        <div
          ref={(el) => {
            panelRefs.current.overview = el;
          }}
          role="tabpanel"
          aria-labelledby="profile-tab-overview"
          tabIndex={activeTab === "overview" ? 0 : undefined}
          {...(activeTab === "overview"
            ? {}
            : ({ hidden: "until-found" } as Record<string, string>))}
          className="tpya-profile-panel"
        >
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left Sidebar: Facebook-style Intro Card */}
            <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Intro</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-1">
                  {profile.bio ? (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">
                      {profile.bio}
                    </p>
                  ) : (
                    <p className="text-sm italic text-muted">
                      Verified member of the Trademore Progressive Youth
                      Association (TPYA).
                    </p>
                  )}

                  <ul className="space-y-3 border-t border-border/70 pt-4 text-sm text-ink/90">
                    {profile.occupation && (
                      <li className="flex items-start gap-3">
                        <Briefcase
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>
                          Works as{" "}
                          <strong className="font-semibold text-ink">
                            {profile.occupation}
                          </strong>
                          {profile.industry ? ` in ${profile.industry}` : ""}
                        </span>
                      </li>
                    )}

                    {!profile.occupation && profile.industry && (
                      <li className="flex items-start gap-3">
                        <Building2
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>
                          Industry:{" "}
                          <strong className="font-semibold text-ink">
                            {profile.industry}
                          </strong>
                        </span>
                      </li>
                    )}

                    {employmentLabel && (
                      <li className="flex items-start gap-3">
                        <User
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>{employmentLabel}</span>
                      </li>
                    )}

                    {(academicLabel || profile.education_qualification) && (
                      <li className="flex items-start gap-3">
                        <BookOpen
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>
                          {[academicLabel, profile.education_qualification]
                            .filter(Boolean)
                            .join(" — ")}
                        </span>
                      </li>
                    )}

                    {currentOfficer && (
                      <li className="flex items-start gap-3">
                        <Award
                          className="mt-0.5 size-4 shrink-0 text-[#B5340E]"
                          aria-hidden="true"
                        />
                        <span>
                          Current TPYA{" "}
                          <strong className="font-semibold text-ink">
                            {currentOfficer.position_title}
                          </strong>
                        </span>
                      </li>
                    )}

                    {businesses.length > 0 ? (
                      <li className="flex items-start gap-3">
                        <Store
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>
                          Runs{" "}
                          <strong className="font-semibold text-ink">
                            {businesses.map((b) => b.name).join(", ")}
                          </strong>
                        </span>
                      </li>
                    ) : profile.owns_business ? (
                      <li className="flex items-start gap-3">
                        <Store
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>Business Owner in Trademore Estate</span>
                      </li>
                    ) : null}

                    <li className="flex items-start gap-3">
                      <MapPin
                        className="mt-0.5 size-4 shrink-0 text-forest"
                        aria-hidden="true"
                      />
                      <span>Trademore Estate, Ubani, Umuahia</span>
                    </li>

                    <li className="flex items-start gap-3">
                      <Calendar
                        className="mt-0.5 size-4 shrink-0 text-forest"
                        aria-hidden="true"
                      />
                      <span>Joined {formatDate(profile.created_at)}</span>
                    </li>

                    {socialUrl && (
                      <li className="flex items-start gap-3">
                        <Globe
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <a
                          href={socialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-forest hover:underline break-all"
                        >
                          <span>{getSocialHostLabel(socialUrl)}</span>
                          <ExternalLink
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    )}
                  </ul>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => selectTab("about")}
                      className={buttonStyles({
                        variant: "outline",
                        size: "sm",
                        fullWidth: true,
                      })}
                    >
                      See Full About Details
                    </button>
                  </div>
                </CardContent>
              </Card>

              {skills.length > 0 && (
                <Card className="rounded-2xl border-[#1C4425]/12">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">
                        Skills &amp; Expertise
                      </CardTitle>
                      <span className="text-xs font-semibold text-muted">
                        {skills.length}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {skills.map((skill) => (
                        <Badge key={skill.id} variant="neutral">
                          {skill.name}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </aside>

            {/* Right Main Feed Column */}
            <div className="space-y-6 lg:col-span-7">
              {/* Businesses Showcase */}
              {businesses.length > 0 && (
                <section aria-labelledby="overview-businesses-heading" className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      id="overview-businesses-heading"
                      className="font-display text-lg font-bold text-ink"
                    >
                      {businesses.length === 1
                        ? "Member Business"
                        : `Member Businesses (${businesses.length})`}
                    </h2>
                    {businesses.length > 1 && (
                      <button
                        type="button"
                        onClick={() => selectTab("businesses")}
                        className="text-xs font-semibold text-forest hover:underline cursor-pointer"
                      >
                        See all businesses
                      </button>
                    )}
                  </div>
                  <div className="space-y-4">
                    {businesses.slice(0, 2).map((business) => (
                      <BusinessCard
                        key={business.id}
                        business={business}
                        isOwnProfile={isOwnProfile}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Products & Services Showcase */}
              {listings.length > 0 && (
                <section aria-labelledby="overview-catalogue-heading" className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      id="overview-catalogue-heading"
                      className="font-display text-lg font-bold text-ink"
                    >
                      Products &amp; Services ({listings.length})
                    </h2>
                    {listings.length > 4 && (
                      <button
                        type="button"
                        onClick={() => selectTab("catalogue")}
                        className="text-xs font-semibold text-forest hover:underline cursor-pointer"
                      >
                        View full catalogue
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {listings.slice(0, 4).map((item) => (
                      <ListingCard
                        key={item.id}
                        item={item}
                        isOwnProfile={isOwnProfile}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Business owner with no storefront yet */}
              {businesses.length === 0 && profile.owns_business && (
                <Card className="rounded-2xl border-[#1C4425]/12">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Store
                        className="size-5 text-forest"
                        aria-hidden="true"
                      />
                      <span>Enterprise &amp; Business</span>
                    </CardTitle>
                    <CardDescription>
                      {fullName} is a verified business owner in the TPYA
                      community. No public Marketplace storefront has been
                      published yet.
                    </CardDescription>
                  </CardHeader>
                  {isOwnProfile && (
                    <CardContent className="pt-0">
                      <Link
                        href="/member/businesses"
                        className={buttonStyles({
                          variant: "primary",
                          size: "sm",
                        })}
                      >
                        Set Up My Business Storefront
                      </Link>
                    </CardContent>
                  )}
                </Card>
              )}

              {/* Interests & Areas of Contribution */}
              {(profile.interests.length > 0 ||
                profile.committee_interests.length > 0) && (
                <Card className="rounded-2xl border-[#1C4425]/12">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <HeartHandshake
                        className="size-5 text-forest"
                        aria-hidden="true"
                      />
                      <span>Interests &amp; Areas of Contribution</span>
                    </CardTitle>
                    <CardDescription>
                      Community themes and TPYA committees {fullName} cares
                      about and contributes to.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-1">
                    {profile.interests.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Areas of Interest
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {profile.interests.map((interest) => (
                            <span
                              key={interest}
                              className="inline-flex items-center rounded-full border border-[#DCE8CB] bg-[#F1F8E7] px-3 py-1 text-xs font-semibold text-[#1C4425]"
                            >
                              {interest}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {profile.committee_interests.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Areas of Contribution (Committee Interests)
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {profile.committee_interests.map((committee) => (
                            <Badge key={committee} variant="info">
                              <Users
                                className="size-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{committee}</span>
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Leadership & Shared Opportunities */}
              {hasCommunityActivity && (
                <Card className="rounded-2xl border-[#1C4425]/12">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Award
                        className="size-5 text-forest"
                        aria-hidden="true"
                      />
                      <span>Community Leadership &amp; Activity</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-1">
                    {officerTerms.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                          TPYA Executive Service
                        </h3>
                        <ul className="space-y-2.5">
                          {officerTerms.map((term) => (
                            <li
                              key={term.id}
                              className="rounded-xl border border-border bg-canvas/70 p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-display text-sm font-bold text-ink">
                                  {term.position_title}
                                </span>
                                <Badge
                                  variant={term.is_current ? "gold" : "neutral"}
                                >
                                  {term.is_current
                                    ? "Current Officer"
                                    : "Past Officer"}
                                </Badge>
                              </div>
                              {(term.term_start || term.term_end) && (
                                <p className="mt-1 text-xs text-muted">
                                  {term.term_start
                                    ? formatDate(term.term_start)
                                    : "Term start"}{" "}
                                  –{" "}
                                  {term.term_end
                                    ? formatDate(term.term_end)
                                    : "Present"}
                                </p>
                              )}
                              {term.biography && (
                                <p className="mt-2 text-xs leading-relaxed text-ink/85">
                                  {term.biography}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {opportunities.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Opportunities Shared With TPYA
                        </h3>
                        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
                          {opportunities.map((opp) => (
                            <li key={opp.id} className="p-3.5">
                              <Link
                                href={`/opportunities/${opp.slug}`}
                                className="group block space-y-1"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-sm text-ink group-hover:text-forest group-hover:underline">
                                    {opp.title}
                                  </span>
                                  <Badge variant="neutral">
                                    {OPPORTUNITY_CATEGORY_LABELS[opp.category] ??
                                      opp.category}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted">
                                  {[opp.organisation, opp.location]
                                    .filter(Boolean)
                                    .join(" · ") || "Community Opportunity"}
                                  {opp.deadline
                                    ? ` · Closes ${formatDate(opp.deadline)}`
                                    : ""}
                                </p>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Balanced fallback when a member has no businesses, interests, or community activity yet */}
              {!hasBusinessesOrCatalogue &&
                !hasCommunityActivity &&
                profile.interests.length === 0 &&
                profile.committee_interests.length === 0 && (
                  <Card className="rounded-2xl border-[#1C4425]/12">
                    <CardHeader>
                      <CardTitle className="text-lg">
                        Community Profile
                      </CardTitle>
                      <CardDescription>
                        {fullName} is a verified member of Trademore Progressive
                        Youth Association (TPYA).
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <button
                        type="button"
                        onClick={() => selectTab("about")}
                        className={buttonStyles({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        View Full Member Details
                      </button>
                    </CardContent>
                  </Card>
                )}
            </div>
          </div>
        </div>

        {/* TAB 2: ABOUT (Complete structured details) */}
        <div
          ref={(el) => {
            panelRefs.current.about = el;
          }}
          role="tabpanel"
          aria-labelledby="profile-tab-about"
          tabIndex={activeTab === "about" ? 0 : undefined}
          {...(activeTab === "about"
            ? {}
            : ({ hidden: "until-found" } as Record<string, string>))}
          className="tpya-profile-panel"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              {/* Bio */}
              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader>
                  <CardTitle className="text-lg">About {fullName}</CardTitle>
                </CardHeader>
                <CardContent className="pt-1">
                  {profile.bio ? (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90 sm:text-base">
                      {profile.bio}
                    </p>
                  ) : (
                    <p className="text-sm text-muted">
                      No biography added yet.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Career & Education */}
              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader>
                  <CardTitle className="text-lg">
                    Work, Career &amp; Education
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-1">
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-border bg-canvas/60 p-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Occupation / Role
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-ink">
                        {profile.occupation || "Not specified"}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-canvas/60 p-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Industry / Sector
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-ink">
                        {profile.industry || "Not specified"}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-canvas/60 p-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Employment Status
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-ink">
                        {employmentLabel || "Not specified"}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-canvas/60 p-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Academic Level
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-ink">
                        {academicLabel || "Not specified"}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-canvas/60 p-3.5 sm:col-span-2">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Course / Trade Qualification
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-ink">
                        {profile.education_qualification || "Not specified"}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              {/* Skills grouped by category */}
              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader>
                  <CardTitle className="text-lg">
                    Skills &amp; Competencies
                  </CardTitle>
                  <CardDescription>
                    Verified skills and capabilities listed by {fullName}.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-1">
                  {groupedSkills.length === 0 ? (
                    <p className="text-sm text-muted">No skills listed yet.</p>
                  ) : (
                    groupedSkills.map(([category, list]) => (
                      <div key={category} className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                          {category}
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {list.map((skill) => (
                            <Badge key={skill.id} variant="neutral">
                              {skill.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6 lg:col-span-5">
              {/* Interests */}
              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader>
                  <CardTitle className="text-lg">Areas of Interest</CardTitle>
                </CardHeader>
                <CardContent className="pt-1">
                  {profile.interests.length === 0 ? (
                    <p className="text-sm text-muted">
                      No areas of interest listed yet.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {profile.interests.map((interest) => (
                        <span
                          key={interest}
                          className="inline-flex items-center rounded-full border border-[#DCE8CB] bg-[#F1F8E7] px-3 py-1 text-xs font-semibold text-[#1C4425]"
                        >
                          {interest}
                        </span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Areas of Contribution */}
              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader>
                  <CardTitle className="text-lg">
                    Areas of Contribution
                  </CardTitle>
                  <CardDescription>
                    TPYA committees and community initiatives this member is
                    interested in supporting.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-1">
                  {profile.committee_interests.length === 0 ? (
                    <p className="text-sm text-muted">
                      No committee contribution areas listed yet.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {profile.committee_interests.map((committee) => (
                        <li
                          key={committee}
                          className="flex items-center gap-2.5 rounded-xl border border-border bg-canvas/70 px-3.5 py-2.5 text-sm font-medium text-ink"
                        >
                          <Users
                            className="size-4 shrink-0 text-forest"
                            aria-hidden="true"
                          />
                          <span>{committee}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {/* Links & Directory Details */}
              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader>
                  <CardTitle className="text-lg">
                    Community &amp; External Links
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-1 text-sm">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas/60 px-3.5 py-2.5">
                    <span className="text-muted">Community</span>
                    <span className="font-semibold text-ink">
                      Trademore Estate, Ubani
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas/60 px-3.5 py-2.5">
                    <span className="text-muted">Member Since</span>
                    <span className="font-semibold text-ink">
                      {formatDate(profile.created_at)}
                    </span>
                  </div>
                  {socialUrl && (
                    <a
                      href={socialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonStyles({
                        variant: "outline",
                        size: "sm",
                        fullWidth: true,
                      })}
                    >
                      <Globe className="size-4 shrink-0" aria-hidden="true" />
                      <span>Visit {getSocialHostLabel(socialUrl)}</span>
                      <ExternalLink
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* TAB 3: BUSINESSES */}
        <div
          ref={(el) => {
            panelRefs.current.businesses = el;
          }}
          role="tabpanel"
          aria-labelledby="profile-tab-businesses"
          tabIndex={activeTab === "businesses" ? 0 : undefined}
          {...(activeTab === "businesses"
            ? {}
            : ({ hidden: "until-found" } as Record<string, string>))}
          className="tpya-profile-panel"
        >
          <div>
            {businesses.length === 0 ? (
              <EmptyState
                icon={<Store className="size-6" />}
                title="No published businesses yet"
                description={
                  profile.owns_business
                    ? `${fullName} is marked as a business owner, but has not published a public Marketplace storefront yet.`
                    : `${fullName} has not listed any businesses on the TPYA Youth Marketplace yet.`
                }
                action={
                  isOwnProfile ? (
                    <Link
                      href="/member/businesses"
                      className={buttonStyles({ variant: "primary", size: "sm" })}
                    >
                      Add My Business
                    </Link>
                  ) : (
                    <Link
                      href="/marketplace"
                      className={buttonStyles({ variant: "outline", size: "sm" })}
                    >
                      Explore TPYA Marketplace
                    </Link>
                  )
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {businesses.map((business) => (
                  <BusinessCard
                    key={business.id}
                    business={business}
                    isOwnProfile={isOwnProfile}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* TAB 4: PRODUCTS & SERVICES CATALOGUE */}
        <div
          ref={(el) => {
            panelRefs.current.catalogue = el;
          }}
          role="tabpanel"
          aria-labelledby="profile-tab-catalogue"
          tabIndex={activeTab === "catalogue" ? 0 : undefined}
          {...(activeTab === "catalogue"
            ? {}
            : ({ hidden: "until-found" } as Record<string, string>))}
          className="tpya-profile-panel"
        >
          <div>
            {listings.length === 0 ? (
              <EmptyState
                icon={<Package className="size-6" />}
                title="No products or services published yet"
                description={
                  businesses.length > 0
                    ? `Visit ${fullName}'s business storefront or contact them directly to enquire about available offerings.`
                    : `${fullName} has not published any products or services in the Youth Marketplace yet.`
                }
                action={
                  isOwnProfile ? (
                    <Link
                      href="/member/listings"
                      className={buttonStyles({ variant: "primary", size: "sm" })}
                    >
                      Manage My Listings
                    </Link>
                  ) : businesses[0] ? (
                    <Link
                      href={`/marketplace/${businesses[0].slug}`}
                      className={buttonStyles({ variant: "outline", size: "sm" })}
                    >
                      Visit {businesses[0].name}
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {listings.map((item) => (
                  <ListingCard
                    key={item.id}
                    item={item}
                    isOwnProfile={isOwnProfile}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
