import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Wrench,
} from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { BusinessReviewForm } from "@/components/marketplace/BusinessReviewForm";
import { ListingMetaBadges } from "@/components/marketplace/ListingMetaBadges";
import { ListingReportForm } from "@/components/marketplace/ListingReportForm";
import { MarketplaceMessageForm } from "@/components/marketplace/MarketplaceMessageForm";
import {
  Badge,
  Breadcrumbs,
  buttonStyles,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ToastBanner,
} from "@/components/ui";
import {
  BUSINESS_CATEGORY_LABELS,
  formatDate,
  toWhatsAppUrl,
} from "@/lib/format";
import {
  formatListingPrice,
  getListingAvailabilityMeta,
  getListingCategoryLabel,
} from "@/lib/listing-options";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";

function toSafeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function toSafeTelHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d+]/g, "");
  return cleaned.length >= 7 ? `tel:${cleaned}` : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("businesses")
    .select("name, description, category")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) {
    return { title: "Business Not Found" };
  }

  return {
    title: `${data.name} — Youth Marketplace`,
    description: data.description.slice(0, 155),
  };
}

export default async function BusinessDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ item?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const preselectedItemId = typeof sp.item === "string" ? sp.item : "";

  const [shellData, supabase] = await Promise.all([
    getPublicShellData(),
    createClient(),
  ]);

  const { data: business } = await supabase
    .from("businesses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!business) {
    notFound();
  }

  const userReviewsPromise = shellData.user
    ? supabase
        .from("business_reviews")
        .select("*")
        .eq("business_id", business.id)
        .eq("reviewer_id", shellData.user.id)
        .order("created_at", { ascending: false })
    : Promise.resolve({ data: null });

  const [{ data: listings }, { data: publishedReviews }, { data: myReviews }] =
    await Promise.all([
      supabase
        .from("business_listings")
        .select("*")
        .eq("business_id", business.id)
        .eq("status", "published")
        .order("created_at", { ascending: false }),
      supabase
        .from("business_reviews")
        .select("*")
        .eq("business_id", business.id)
        .eq("status", "published")
        .order("created_at", { ascending: false }),
      userReviewsPromise,
    ]);

  const activeListings = listings ?? [];
  const reviews = publishedReviews ?? [];
  const pendingMyReviews = (myReviews ?? []).filter(
    (r) => r.status === "pending_review",
  );

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : null;

  const categoryLabel =
    BUSINESS_CATEGORY_LABELS[business.category] ?? business.category;

  const telHref = business.contact_consent_given
    ? toSafeTelHref(business.public_phone)
    : null;
  const whatsappUrl = business.contact_consent_given
    ? toWhatsAppUrl(
        business.public_whatsapp,
        `Hello ${business.name}, I found your business on the TPYA Youth Marketplace.`,
      )
    : null;
  const emailHref =
    business.contact_consent_given && business.public_email?.trim()
      ? `mailto:${business.public_email.trim()}`
      : null;
  const websiteUrl = business.contact_consent_given
    ? toSafeHttpUrl(business.website_url)
    : null;

  const hasAnyDirectContact = Boolean(
    telHref || whatsappUrl || emailHref || websiteUrl,
  );

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-5xl px-3 py-6 sm:px-6 sm:py-8 space-y-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Marketplace", href: "/marketplace" },
            { label: business.name },
          ]}
        />

        <Card className="overflow-hidden">
          <div className="relative h-44 w-full border-b border-border bg-soft sm:h-56">
            {business.cover_url ? (
              <img
                src={business.cover_url}
                alt={`${business.name} banner`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-soft via-[#e4eee2] to-[#d2e3d0]">
                <Store className="size-16 text-forest/25" aria-hidden="true" />
              </div>
            )}

            <div className="absolute -bottom-6 left-4 flex size-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-surface bg-surface shadow-sm sm:left-6 sm:size-20">
              {business.logo_url ? (
                <img
                  src={business.logo_url}
                  alt={`${business.name} logo`}
                  className="size-full object-cover"
                />
              ) : (
                <span className="font-display text-xl font-bold text-forest">
                  {business.name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          </div>

          <CardHeader className="pt-10 sm:pt-12 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{categoryLabel}</Badge>
              <Badge variant="success">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                <span>Verified TPYA Member</span>
              </Badge>
              {business.is_featured && (
                <Badge variant="gold">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  <span>Featured</span>
                </Badge>
              )}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {business.name}
            </h1>
          </CardHeader>

          <CardContent className="space-y-6 pt-4">
            <p className="whitespace-pre-line text-sm sm:text-base text-ink/90 leading-relaxed">
              {business.description}
            </p>

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas/70 p-4 sm:grid-cols-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Service Area
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {business.service_area || "Trademore Estate & environs"}
                  </dd>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-2.5">
                <Clock className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Opening Hours
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {business.opening_hours || "Contact business to confirm hours"}
                  </dd>
                </div>
              </div>
            </dl>

            <section aria-labelledby="direct-contact-heading" className="space-y-3">
              <h2
                id="direct-contact-heading"
                className="font-display text-lg font-semibold text-ink"
              >
                Direct Contact
              </h2>

              {business.contact_consent_given ? (
                hasAnyDirectContact ? (
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonStyles({ variant: "primary", size: "md" })}
                      >
                        <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                        <span>Chat on WhatsApp</span>
                      </a>
                    )}
                    {telHref && (
                      <a
                        href={telHref}
                        className={buttonStyles({ variant: "outline", size: "md" })}
                      >
                        <Phone className="size-4 shrink-0" aria-hidden="true" />
                        <span>Call {business.public_phone}</span>
                      </a>
                    )}
                    {emailHref && (
                      <a
                        href={emailHref}
                        className={buttonStyles({ variant: "outline", size: "md" })}
                      >
                        <Mail className="size-4 shrink-0" aria-hidden="true" />
                        <span>Email Business</span>
                      </a>
                    )}
                    {websiteUrl && (
                      <a
                        href={websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonStyles({ variant: "outline", size: "md" })}
                      >
                        <Globe className="size-4 shrink-0" aria-hidden="true" />
                        <span>Visit Website</span>
                        <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted">
                    This business has enabled contact consent but has not added phone,
                    WhatsApp, email, or website details yet.
                  </p>
                )
              ) : (
                <p className="rounded-xl border border-border bg-canvas px-4 py-3 text-sm text-muted">
                  Direct contact buttons are hidden because the business owner has not
                  enabled public contact consent.
                </p>
              )}
            </section>
          </CardContent>
        </Card>

        <section aria-labelledby="catalogue-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="catalogue-heading"
              className="font-display text-xl font-bold text-ink"
            >
              Products &amp; Services Catalogue
            </h2>
            <span className="shrink-0 whitespace-nowrap text-sm text-muted">
              {activeListings.length} {activeListings.length === 1 ? "item" : "items"}
            </span>
          </div>

          {activeListings.length === 0 ? (
            <EmptyState
              icon={<Package className="size-6" />}
              title="No catalogue items published yet"
              description="Contact the business directly (when enabled) to enquire about current offerings and pricing."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {activeListings.map((item) => {
                const isService = item.listing_type === "service";
                const avail = getListingAvailabilityMeta(
                  item.availability,
                  item.listing_type,
                );
                const categoryLabel = getListingCategoryLabel(item.category);
                const displayPrice = formatListingPrice(item);

                return (
                  <Card key={item.id} className="flex flex-col overflow-hidden">
                    {item.images[0] ? (
                      <div className="relative h-44 w-full border-b border-border bg-soft">
                        <img
                          src={item.images[0]}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                        {item.images.length > 1 && (
                          <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                            +{item.images.length - 1} more
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex h-32 w-full items-center justify-center border-b border-border bg-gradient-to-br from-soft to-[#e2eed9]">
                        {isService ? (
                          <Wrench
                            className="size-9 text-forest/30"
                            aria-hidden="true"
                          />
                        ) : (
                          <Package
                            className="size-9 text-forest/30"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    )}
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={isService ? "info" : "forest"}>
                            {isService ? (
                              <Wrench
                                className="size-3 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Package
                                className="size-3 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span>{isService ? "Service" : "Product"}</span>
                          </Badge>
                          <Badge variant={avail.variant}>{avail.label}</Badge>
                          {categoryLabel && (
                            <Badge variant="neutral">{categoryLabel}</Badge>
                          )}
                        </div>
                        <span className="font-display text-base font-bold text-forest">
                          {displayPrice}
                        </span>
                      </div>
                      <CardTitle className="mt-1.5 text-lg">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col justify-between gap-3 pt-2">
                      <div className="space-y-3">
                        {item.description && (
                          <p className="whitespace-pre-line text-sm text-muted leading-relaxed">
                            {item.description}
                          </p>
                        )}
                        <ListingMetaBadges item={item} variant="detailed" />
                      </div>
                      {shellData.user?.id !== business.owner_id && (
                        <div className="pt-1">
                          <Link
                            href={`/marketplace/${business.slug}?item=${item.id}#message-seller`}
                            className={buttonStyles({ variant: "outline", size: "sm" })}
                          >
                            <MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>{isService ? "Book / Enquire" : "Enquire to Buy"}</span>
                          </Link>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <MarketplaceMessageForm
          businessId={business.id}
          businessName={business.name}
          slug={business.slug}
          listings={activeListings.map((l) => ({ id: l.id, title: l.title }))}
          selectedListingId={
            activeListings.some((l) => l.id === preselectedItemId)
              ? preselectedItemId
              : ""
          }
          isLoggedIn={Boolean(shellData.user)}
          isOwner={shellData.user?.id === business.owner_id}
          defaultBuyerName={shellData.user?.fullName ?? ""}
        />

        <section aria-labelledby="reviews-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="reviews-heading"
              className="font-display text-xl font-bold text-ink"
            >
              Customer Reviews
            </h2>
            {avgRating ? (
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Star className="size-4 fill-gold text-gold" aria-hidden="true" />
                <span>
                  {avgRating} / 5 ({reviews.length}{" "}
                  {reviews.length === 1 ? "review" : "reviews"})
                </span>
              </p>
            ) : (
              <span className="text-sm text-muted">No published reviews yet</span>
            )}
          </div>

          {pendingMyReviews.length > 0 && (
            <ToastBanner
              variant="info"
              message="You have a submitted review awaiting moderator approval."
            />
          )}

          {reviews.length > 0 && (
            <ul className="space-y-3">
              {reviews.map((review) => (
                <li
                  key={review.id}
                  className="rounded-2xl border border-border bg-surface p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-flex items-center gap-0.5 text-gold"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={[
                              "size-4",
                              idx < review.rating
                                ? "fill-gold text-gold"
                                : "text-border",
                            ].join(" ")}
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      <span className="text-xs font-semibold text-ink">
                        {shellData.user?.id === review.reviewer_id
                          ? "Your Review"
                          : "Community Member"}
                      </span>
                    </div>
                    <time
                      dateTime={review.created_at}
                      className="text-xs text-muted"
                    >
                      {formatDate(review.created_at)}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink/90 leading-relaxed">
                    {review.comment}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <BusinessReviewForm
            businessId={business.id}
            slug={business.slug}
            isLoggedIn={Boolean(shellData.user)}
            isOwner={shellData.user?.id === business.owner_id}
          />
        </section>

        <ListingReportForm
          businessId={business.id}
          businessName={business.name}
          slug={business.slug}
          listings={activeListings.map((l) => ({ id: l.id, title: l.title }))}
        />

        <div>
          <Link
            href="/marketplace"
            className={buttonStyles({ variant: "outline" })}
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>Back to Marketplace</span>
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
