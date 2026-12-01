"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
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
  Wrench,
  X,
} from "@/components/icons";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";
import { ListingMetaBadges } from "@/components/marketplace/ListingMetaBadges";
import {
  ACADEMIC_LEVEL_LABELS,
  BUSINESS_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_LABELS,
  formatDate,
  toWhatsAppUrl,
} from "@/lib/format";
import {
  formatListingPrice,
  getListingAvailabilityMeta,
  getListingCategoryLabel,
} from "@/lib/listing-options";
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

type ProfileTabKey = "overview" | "business";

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

function ProductGridCard({
  item,
  onSelect,
}: {
  item: MemberProfileListing;
  onSelect: (item: MemberProfileListing) => void;
}) {
  const isService = item.listing_type === "service";
  const avail = getListingAvailabilityMeta(
    item.availability,
    item.listing_type,
  );
  const categoryLabel = getListingCategoryLabel(item.category);
  const displayPrice = formatListingPrice(item);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#1C4425]/14 bg-surface text-left shadow-xs transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-[#1C4425]/35 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
    >
      {item.images[0] ? (
        <div className="relative h-44 w-full overflow-hidden border-b border-border bg-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.images[0]}
            alt={item.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {item.images.length > 1 && (
            <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
              +{item.images.length - 1} more
            </span>
          )}
        </div>
      ) : (
        <div className="flex h-36 w-full items-center justify-center border-b border-border bg-gradient-to-br from-soft to-[#e2eed9]">
          {isService ? (
            <Wrench className="size-10 text-forest/30" aria-hidden="true" />
          ) : (
            <Package className="size-10 text-forest/30" aria-hidden="true" />
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={isService ? "info" : "forest"}>
                {isService ? (
                  <Wrench className="size-3 shrink-0" aria-hidden="true" />
                ) : (
                  <Package className="size-3 shrink-0" aria-hidden="true" />
                )}
                <span>{isService ? "Service" : "Product"}</span>
              </Badge>
              <Badge variant={avail.variant}>{avail.label}</Badge>
            </div>
            <span className="font-display text-sm font-bold text-forest">
              {displayPrice}
            </span>
          </div>

          <h3 className="font-display text-base font-bold text-ink transition-colors group-hover:text-forest">
            {item.title}
          </h3>

          {categoryLabel && (
            <p className="text-xs font-medium text-muted">{categoryLabel}</p>
          )}

          {item.description && (
            <p className="line-clamp-2 text-sm leading-relaxed text-muted">
              {item.description}
            </p>
          )}

          <ListingMetaBadges item={item} variant="compact" />
        </div>

        <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs font-semibold text-forest">
          <span>View details</span>
          <ArrowRight
            className="size-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </div>
    </button>
  );
}

function ProductDetailDialog({
  item,
  business,
  isOwnProfile,
  onClose,
}: {
  item: MemberProfileListing | null;
  business: MemberProfileBusiness | null;
  isOwnProfile: boolean;
  onClose: () => void;
}) {
  const dialogRef = React.useRef<HTMLDialogElement | null>(null);
  const [imageSelection, setImageSelection] = React.useState<{
    itemId: string;
    index: number;
  } | null>(null);
  const activeImageIdx =
    item && imageSelection?.itemId === item.id ? imageSelection.index : 0;

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (item) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [item]);

  // Progressive fallback for click-outside light dismiss where closedby="any" is unsupported (e.g. Safari)
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === "undefined") return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const handleCloseEvent = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    onClose();
  };

  const isService = item?.listing_type === "service";

  const avail = item
    ? getListingAvailabilityMeta(item.availability, item.listing_type)
    : null;

  const categoryLabel = item ? getListingCategoryLabel(item.category) : null;

  const displayPrice = item ? formatListingPrice(item) : "";

  const activeImage =
    item && item.images.length > 0
      ? (item.images[activeImageIdx] ?? item.images[0])
      : null;

  const whatsappUrl =
    item && business && business.contact_consent_given && !isOwnProfile
      ? toWhatsAppUrl(
          business.public_whatsapp,
          `Hello ${business.name}, I'm interested in "${item.title}" listed on the TPYA directory.`,
        )
      : null;

  const telHref =
    item && business && business.contact_consent_given && !isOwnProfile
      ? toSafeTelHref(business.public_phone)
      : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="product-detail-dialog-title"
      onClose={handleCloseEvent}
      className="tpya-detail-dialog"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {item && (
        <>
          {/* Modal Header */}
          <div className="flex items-start justify-between gap-4 border-b border-border bg-surface px-5 py-4 sm:px-6">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={isService ? "info" : "forest"}>
                  {isService ? (
                    <Wrench className="size-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <Package className="size-3 shrink-0" aria-hidden="true" />
                  )}
                  <span>{isService ? "Service" : "Product"}</span>
                </Badge>
                {avail && <Badge variant={avail.variant}>{avail.label}</Badge>}
                {categoryLabel && (
                  <Badge variant="neutral">{categoryLabel}</Badge>
                )}
              </div>
              <h1
                id="product-detail-dialog-title"
                className="font-display text-lg font-extrabold text-ink sm:text-xl"
              >
                {item.title}
              </h1>
              <p className="text-xs font-medium text-muted">
                {item.businessName} · Listed {formatDate(item.created_at)}
              </p>
            </div>
            <form method="dialog" className="shrink-0">
              <button
                type="submit"
                autoFocus
                aria-label="Close product details"
                className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-canvas text-ink transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {activeImage ? (
              <div className="space-y-2.5">
                <div className="overflow-hidden rounded-2xl border border-border bg-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeImage}
                    alt={item.title}
                    className="max-h-72 w-full object-cover sm:max-h-80"
                  />
                </div>
                {item.images.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {item.images.map((src, idx) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() =>
                          setImageSelection({ itemId: item.id, index: idx })
                        }
                        aria-label={`View image ${idx + 1} of ${item.images.length}`}
                        aria-pressed={idx === activeImageIdx}
                        className={[
                          "size-14 overflow-hidden rounded-xl border-2 transition-opacity cursor-pointer",
                          idx === activeImageIdx
                            ? "border-forest opacity-100"
                            : "border-border opacity-70 hover:opacity-100",
                        ].join(" ")}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt=""
                          className="size-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-44 w-full items-center justify-center rounded-2xl border border-border bg-gradient-to-br from-soft to-[#e2eed9]">
                {isService ? (
                  <Wrench className="size-12 text-forest/30" aria-hidden="true" />
                ) : (
                  <Package className="size-12 text-forest/30" aria-hidden="true" />
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-canvas/80 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Price
                </p>
                <p className="font-display text-xl font-extrabold text-forest">
                  {displayPrice}
                </p>
              </div>
              {business?.service_area && (
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Service Area
                  </p>
                  <p className="text-sm font-semibold text-ink">
                    {business.service_area}
                  </p>
                </div>
              )}
            </div>

            <ListingMetaBadges item={item} variant="detailed" />

            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Description
              </h2>
              {item.description ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90 sm:text-base">
                  {item.description}
                </p>
              ) : (
                <p className="text-sm text-muted">
                  Contact {item.businessName} for full specifications, pricing,
                  and availability.
                </p>
              )}
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border bg-canvas/70 px-5 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              {item.businessSlug && (
                <Link
                  href={
                    isOwnProfile
                      ? `/marketplace/${item.businessSlug}`
                      : `/marketplace/${item.businessSlug}?item=${item.id}#message-seller`
                  }
                  className={buttonStyles({ variant: "primary", size: "sm" })}
                >
                  <MessageCircle
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {isOwnProfile
                      ? "View in Storefront"
                      : isService
                        ? "Book / Enquire"
                        : "Enquire to Buy"}
                  </span>
                </Link>
              )}

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  <MessageCircle
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>WhatsApp</span>
                </a>
              )}

              {telHref && (
                <a
                  href={telHref}
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  <Phone className="size-4 shrink-0" aria-hidden="true" />
                  <span>Call</span>
                </a>
              )}
            </div>

            <form method="dialog">
              <button
                type="submit"
                className={buttonStyles({ variant: "ghost", size: "sm" })}
              >
                Close
              </button>
            </form>
          </div>
        </>
      )}
    </dialog>
  );
}

function BusinessSection({
  business,
  listings,
  isOwnProfile,
  onSelectListing,
}: {
  business: MemberProfileBusiness;
  listings: MemberProfileListing[];
  isOwnProfile: boolean;
  onSelectListing: (item: MemberProfileListing) => void;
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
    <section
      aria-labelledby={`business-heading-${business.id}`}
      className="space-y-5"
    >
      {/* Business Header Card */}
      <Card className="overflow-hidden rounded-2xl border-[#1C4425]/14">
        <div className="relative h-32 w-full border-b border-border bg-soft sm:h-40">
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

          <div className="absolute -bottom-5 left-5 flex size-14 items-center justify-center overflow-hidden rounded-2xl border-2 border-surface bg-surface shadow-sm sm:size-16">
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

          <CardTitle
            id={`business-heading-${business.id}`}
            className="text-xl sm:text-2xl"
          >
            <Link
              href={`/marketplace/${business.slug}`}
              className="text-ink transition-colors hover:text-forest hover:underline"
            >
              {business.name}
            </Link>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4 pt-1">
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
              <span>Open Storefront</span>
            </Link>

            {!isOwnProfile && whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({ variant: "outline", size: "sm" })}
              >
                <MessageCircle
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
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
                <ExternalLink
                  className="size-3 shrink-0"
                  aria-hidden="true"
                />
              </a>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Products & Services Grid for this Business */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-ink sm:text-lg">
            Products &amp; Services ({listings.length})
          </h3>
          {listings.length > 0 && (
            <p className="text-xs text-muted">
              Click any item to view full details
            </p>
          )}
        </div>

        {listings.length === 0 ? (
          <Card className="rounded-2xl border-dashed border-border bg-surface/70">
            <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
              <Package className="size-7 text-muted/60" aria-hidden="true" />
              <p className="text-sm font-medium text-ink">
                No products or services listed yet
              </p>
              <p className="max-w-md text-xs text-muted">
                {isOwnProfile
                  ? "Add items or services to showcase them directly on your profile."
                  : `Visit ${business.name}'s storefront or reach out directly for offerings.`}
              </p>
              {isOwnProfile && (
                <Link
                  href="/member/listings"
                  className={buttonStyles({
                    variant: "outline",
                    size: "sm",
                    className: "mt-1",
                  })}
                >
                  Add Products &amp; Services
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item) => (
              <ProductGridCard
                key={item.id}
                item={item}
                onSelect={onSelectListing}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function MemberProfileView({
  detail,
  directoryHref,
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
  const [selectedListing, setSelectedListing] =
    React.useState<MemberProfileListing | null>(null);

  const tablistRef = React.useRef<HTMLDivElement | null>(null);
  const tabRefs = React.useRef<Record<ProfileTabKey, HTMLButtonElement | null>>(
    {
      overview: null,
      business: null,
    },
  );
  const panelRefs = React.useRef<Record<ProfileTabKey, HTMLDivElement | null>>({
    overview: null,
    business: null,
  });

  const tabs: Array<{
    key: ProfileTabKey;
    label: string;
    count?: number;
  }> = React.useMemo(
    () => [
      { key: "overview", label: "Overview" },
      {
        key: "business",
        label: "Business",
        count:
          listings.length > 0
            ? listings.length
            : businesses.length > 0
              ? businesses.length
              : undefined,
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

  const hasCommunityActivity =
    officerTerms.length > 0 || opportunities.length > 0;

  const listingsByBusiness = React.useMemo(() => {
    const map = new Map<string, MemberProfileListing[]>();
    for (const item of listings) {
      const list = map.get(item.business_id) ?? [];
      list.push(item);
      map.set(item.business_id, list);
    }
    return map;
  }, [listings]);

  const selectedBusiness = React.useMemo(() => {
    if (!selectedListing) return null;
    return (
      businesses.find((b) => b.id === selectedListing.business_id) ?? null
    );
  }, [businesses, selectedListing]);

  return (
    <div className="space-y-5">
      <div>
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

      {/* Profile Header Card */}
      <Card className="overflow-hidden rounded-3xl border-[#1C4425]/14 bg-surface shadow-sm">
        {/* Clean Cover Banner */}
        <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-[#13311A] via-[#1C4425] to-[#23542F] sm:h-48">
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

          {currentOfficer && (
            <div className="relative flex h-full items-start justify-end p-4 sm:p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FEB835]/40 bg-[#FEB835]/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                <Award className="size-3.5 text-[#FEB835]" aria-hidden="true" />
                <span>{currentOfficer.position_title}</span>
              </span>
            </div>
          )}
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
                      onClick={() => selectTab("business")}
                      className={buttonStyles({
                        variant: "primary",
                        size: "sm",
                      })}
                    >
                      <Store className="size-4 shrink-0" aria-hidden="true" />
                      <span>View Business</span>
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

        {/* Two-Tab Navigation: Overview & Business */}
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

      {/* Profile Tab Panels */}
      <div className="tpya-profile-panels">
        {/* TAB 1: OVERVIEW (All user details consolidated cleanly) */}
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
            {/* Left Column: About & Skills */}
            <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">About</CardTitle>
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
                          <button
                            type="button"
                            onClick={() => selectTab("business")}
                            className="font-semibold text-forest hover:underline cursor-pointer"
                          >
                            {businesses.map((b) => b.name).join(", ")}
                          </button>
                        </span>
                      </li>
                    ) : profile.owns_business ? (
                      <li className="flex items-start gap-3">
                        <Store
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>Business Owner</span>
                      </li>
                    ) : null}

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
                          className="inline-flex items-center gap-1 break-all font-semibold text-forest hover:underline"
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
                </CardContent>
              </Card>

              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      Skills &amp; Competencies
                    </CardTitle>
                    {skills.length > 0 && (
                      <span className="text-xs font-semibold text-muted">
                        {skills.length}
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 pt-1">
                  {groupedSkills.length === 0 ? (
                    <p className="text-sm text-muted">No skills listed yet.</p>
                  ) : (
                    groupedSkills.map(([category, list]) => (
                      <div key={category} className="space-y-2">
                        {groupedSkills.length > 1 && (
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                            {category}
                          </h3>
                        )}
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
            </aside>

            {/* Right Column: Career & Education, Interests, Community Activity */}
            <div className="space-y-6 lg:col-span-7">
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

              <Card className="rounded-2xl border-[#1C4425]/12">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <HeartHandshake
                      className="size-5 text-forest"
                      aria-hidden="true"
                    />
                    <span>Interests &amp; Areas of Contribution</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 pt-1">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Areas of Interest
                    </h3>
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
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Committee Interests
                    </h3>
                    {profile.committee_interests.length === 0 ? (
                      <p className="text-sm text-muted">
                        No committee contribution areas listed yet.
                      </p>
                    ) : (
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
                    )}
                  </div>
                </CardContent>
              </Card>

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
                                  <span className="text-sm font-semibold text-ink group-hover:text-forest group-hover:underline">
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
            </div>
          </div>
        </div>

        {/* TAB 2: BUSINESS (Business Name + Clickable Grid of Products & Services) */}
        <div
          ref={(el) => {
            panelRefs.current.business = el;
          }}
          role="tabpanel"
          aria-labelledby="profile-tab-business"
          tabIndex={activeTab === "business" ? 0 : undefined}
          {...(activeTab === "business"
            ? {}
            : ({ hidden: "until-found" } as Record<string, string>))}
          className="tpya-profile-panel"
        >
          <div className="space-y-8">
            {businesses.length === 0 ? (
              <EmptyState
                icon={<Store className="size-6" />}
                title="No published business yet"
                description={
                  profile.owns_business
                    ? `${fullName} is marked as a business owner, but has not published a public Marketplace storefront yet.`
                    : `${fullName} has not listed a business on the TPYA Youth Marketplace yet.`
                }
                action={
                  isOwnProfile ? (
                    <Link
                      href="/member/businesses"
                      className={buttonStyles({
                        variant: "primary",
                        size: "sm",
                      })}
                    >
                      Add My Business
                    </Link>
                  ) : (
                    <Link
                      href="/marketplace"
                      className={buttonStyles({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Explore TPYA Marketplace
                    </Link>
                  )
                }
              />
            ) : (
              businesses.map((business) => (
                <BusinessSection
                  key={business.id}
                  business={business}
                  listings={listingsByBusiness.get(business.id) ?? []}
                  isOwnProfile={isOwnProfile}
                  onSelectListing={setSelectedListing}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Product / Service Detail Modal */}
      <ProductDetailDialog
        item={selectedListing}
        business={selectedBusiness}
        isOwnProfile={isOwnProfile}
        onClose={() => setSelectedListing(null)}
      />
    </div>
  );
}
