import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Clock,
  MapPin,
  PhoneCall,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading, RevealGroup } from "@/components/animate-ui";
import {
  Badge,
  Button,
  buttonStyles,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  SparkAccent,
  StickerBadge,
} from "@/components/ui";
import { BUSINESS_CATEGORY_LABELS } from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export const metadata: Metadata = {
  title: "Youth Enterprise Marketplace",
  description:
    "Discover youth-owned businesses, artisans, and services across Trademore Estate, Ubani, Umuahia. Directory and direct contact only.",
};

type BusinessRow = Database["public"]["Tables"]["businesses"]["Row"];

interface MarketplaceSearchParams {
  q?: string;
  category?: string;
}

const ORANGE_CTA_CLASSES =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#D64215] px-5 py-2.5 text-sm sm:text-base font-semibold text-white shadow-xs transition-[background-color,transform] duration-150 ease-out hover:bg-[#B8350E] active:bg-[#9E2E0C] motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C4425] select-none cursor-pointer";

function sanitizeOrFilterTerm(raw: string): string {
  return raw.replace(/[,()*]/g, " ").trim();
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function BusinessCard({ business }: { business: BusinessRow }) {
  const categoryLabel =
    BUSINESS_CATEGORY_LABELS[business.category] ?? business.category;

  return (
    <Card
      interactive
      className={[
        "flex flex-col justify-between overflow-hidden rounded-2xl bg-white",
        business.is_featured
          ? "border-[#FEB835] ring-1 ring-[#FEB835]/35"
          : "border-[#DCE7D8]",
      ].join(" ")}
    >
      <div className="min-w-0">
        <div className="relative h-40 w-full overflow-hidden border-b border-[#DCE7D8] bg-[#F1F8E7]">
          {business.cover_url ? (
            <img
              src={business.cover_url}
              alt={`${business.name} cover`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-between bg-gradient-to-br from-[#F1F8E7] via-[#E5F0D5] to-[#FFF4EE] px-5">
              <div className="flex size-14 items-center justify-center rounded-2xl border border-[#DCE7D8] bg-white font-display text-lg font-extrabold text-[#1C4425] shadow-xs">
                {business.logo_url ? (
                  <img
                    src={business.logo_url}
                    alt={`${business.name} logo`}
                    loading="lazy"
                    decoding="async"
                    className="size-full rounded-2xl object-cover"
                  />
                ) : (
                  <span aria-hidden="true">{getInitials(business.name)}</span>
                )}
              </div>
              <Store className="size-11 text-[#1C4425]/15" aria-hidden="true" />
            </div>
          )}

          {business.cover_url && business.logo_url && (
            <div className="absolute bottom-2.5 left-3 size-12 overflow-hidden rounded-xl border-2 border-white bg-white shadow-sm">
              <img
                src={business.logo_url}
                alt={`${business.name} logo`}
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
            </div>
          )}
        </div>

        <CardHeader className="space-y-2.5 pt-4 sm:pt-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="forest"
              className="border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
            >
              {categoryLabel}
            </Badge>
            <Badge variant="success">
              <ShieldCheck className="size-3" aria-hidden="true" />
              <span>Verified Member</span>
            </Badge>
            {business.is_featured && (
              <Badge
                variant="gold"
                className="border-[#FEB835] bg-[#FFF4D6] text-[#6D4E0E]"
              >
                <Sparkles className="size-3" aria-hidden="true" />
                <span>Featured</span>
              </Badge>
            )}
            {business.is_demo && <Badge variant="warning">Sample</Badge>}
          </div>
          <CardTitle className="break-words text-[#1C4425]">
            {business.name}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3.5 pt-3">
          <p className="line-clamp-3 text-sm leading-relaxed text-muted">
            {business.description}
          </p>

          <dl className="space-y-2 rounded-xl bg-[#F1F8E7]/70 p-3 text-xs sm:text-sm text-muted">
            <div className="flex items-start gap-2">
              <dt className="sr-only">Service area</dt>
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-[#1C4425]"
                aria-hidden="true"
              />
              <dd className="min-w-0 break-words font-medium text-[#1C4425]">
                {business.service_area || "Trademore Estate, Ubani, Umuahia"}
              </dd>
            </div>
            {business.opening_hours && (
              <div className="flex items-start gap-2">
                <dt className="sr-only">Opening hours</dt>
                <Clock
                  className="mt-0.5 size-4 shrink-0 text-[#1C4425]"
                  aria-hidden="true"
                />
                <dd className="min-w-0 break-words">{business.opening_hours}</dd>
              </div>
            )}
            {business.contact_consent_given && (
              <div className="flex items-start gap-2 text-[#B8350E]">
                <dt className="sr-only">Contact availability</dt>
                <PhoneCall className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <dd className="font-semibold">Direct contact available</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </div>

      <CardFooter className="pt-1">
        <Link
          href={`/marketplace/${business.slug}`}
          className={
            business.is_featured
              ? `${ORANGE_CTA_CLASSES} w-full`
              : buttonStyles({ variant: "primary", fullWidth: true, pill: true })
          }
        >
          View Business &amp; Catalogue
        </Link>
      </CardFooter>
    </Card>
  );
}

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<MarketplaceSearchParams>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const category =
    params.category && params.category in BUSINESS_CATEGORY_LABELS
      ? params.category
      : "";

  const [shellData, supabase] = await Promise.all([
    getPublicShellData(),
    createClient(),
  ]);

  let bizQuery = supabase
    .from("businesses")
    .select("*")
    .eq("status", "published")
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (category) {
    bizQuery = bizQuery.eq("category", category);
  }
  if (q) {
    const safeQ = sanitizeOrFilterTerm(q);
    if (safeQ) {
      bizQuery = bizQuery.or(
        `name.ilike.%${safeQ}%,description.ilike.%${safeQ}%,service_area.ilike.%${safeQ}%`,
      );
    }
  }

  const { data: businesses, error } = await bizQuery;
  const allBusinesses = businesses ?? [];
  const featuredBusinesses = allBusinesses.filter((b) => b.is_featured);
  const hasActiveFilters = Boolean(q || category);

  const buildCategoryHref = (catKey: string) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (catKey) sp.set("category", catKey);
    const qs = sp.toString();
    return qs ? `/marketplace?${qs}` : "/marketplace";
  };

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6 sm:py-8">
        {/* Vibrant Color-Blocked Hero Header */}
        <header className="relative overflow-hidden rounded-3xl border border-[#DCE7D8] bg-gradient-to-br from-[#F1F8E7] via-[#E5F0D5] to-[#FFF4EE] p-5 sm:p-8">
          <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <StickerBadge
                  variant="orange"
                  tilt="left"
                  className="bg-[#D64215] text-white"
                >
                  Buy Youth Local
                </StickerBadge>
              </div>

              <div className="flex items-start gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1C4425] sm:text-4xl">
                  <AnimatedHeading text="Youth Marketplace" />
                </h1>
                <SparkAccent color="orange" className="-mt-1 size-6 sm:size-7" />
              </div>

              <p className="max-w-2xl font-sans text-sm leading-relaxed text-[#385346] sm:text-base">
                Support verified youth entrepreneurs, artisans, and service providers
                across Trademore Estate &amp; Abia State.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/member/businesses"
                  className={`${ORANGE_CTA_CLASSES} w-full sm:w-auto`}
                >
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>List Your Business</span>
                </Link>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="w-52 overflow-hidden rounded-2xl border border-[#DCE7D8] bg-white p-2 shadow-sm">
                <Image
                  src="/illustrations/hub-marketplace.jpg"
                  alt=""
                  width={360}
                  height={270}
                  className="h-auto w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        <div className="space-y-4">
          <search aria-label="Search marketplace businesses">
            <form
              method="GET"
              action="/marketplace"
              className="flex flex-col gap-3 rounded-2xl border border-[#DCE7D8] bg-white p-4 sm:flex-row sm:items-end sm:p-5"
            >
              {category && <input type="hidden" name="category" value={category} />}
              <div className="min-w-0 flex-1">
                <FormField id="mkt-q" label="Search businesses or services">
                  <Input
                    id="mkt-q"
                    name="q"
                    type="search"
                    defaultValue={q}
                    placeholder="Business name, tailoring, catering, repairs..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="search"
                  />
                </FormField>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <Button
                  type="submit"
                  variant="primary"
                  pill
                  className="w-full sm:w-auto"
                >
                  <Search className="size-4 shrink-0" aria-hidden="true" />
                  <span>Search</span>
                </Button>
                {hasActiveFilters && (
                  <Link
                    href="/marketplace"
                    className={buttonStyles({
                      variant: "outline",
                      pill: true,
                      className: "w-full sm:w-auto",
                    })}
                  >
                    Clear
                  </Link>
                )}
              </div>
            </form>
          </search>

          <nav aria-label="Business categories" className="min-w-0">
            <div
              data-nowrap="true"
              className="-mx-3 flex flex-nowrap items-center gap-2 overflow-x-auto snap-x snap-mandatory px-3 pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
            >
              <Link
                href={buildCategoryHref("")}
                aria-current={!category ? "page" : undefined}
                className={[
                  "snap-start shrink-0 inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  !category
                    ? "border-[#D64215] bg-[#D64215] text-white shadow-xs"
                    : "border-[#DCE7D8] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
                ].join(" ")}
              >
                All Categories
              </Link>
              {Object.entries(BUSINESS_CATEGORY_LABELS).map(([key, label]) => {
                const active = category === key;
                return (
                  <Link
                    key={key}
                    href={buildCategoryHref(key)}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "snap-start shrink-0 inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                      active
                        ? "border-[#D64215] bg-[#D64215] text-white shadow-xs"
                        : "border-[#DCE7D8] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
                    ].join(" ")}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>

        {error ? (
          <EmptyState
            icon={<Store className="size-6" />}
            title="Unable to load marketplace businesses right now"
            description="Please refresh the page or try again shortly."
          />
        ) : allBusinesses.length === 0 ? (
          !hasActiveFilters ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#DCE7D8] bg-[#F1F8E7]/60 px-5 py-10 text-center sm:px-8 sm:py-12">
              <Image
                src="/illustrations/hub-marketplace.jpg"
                alt=""
                width={480}
                height={360}
                className="mb-5 h-auto w-full max-w-[210px] rounded-2xl object-contain shadow-xs"
              />
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No youth businesses published yet
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Verified TPYA members can register and publish their business profile and
                service catalogue for Trademore Estate, Ubani, Umuahia residents.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/member/businesses" className={ORANGE_CTA_CLASSES}>
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>List Your Business</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#F2C7B8] bg-[#FFF4EE]/70 px-5 py-10 text-center sm:px-8 sm:py-12">
              <Image
                src="/illustrations/empty-governance.jpg"
                alt=""
                width={480}
                height={360}
                className="mb-5 h-auto w-full max-w-[190px] rounded-2xl object-contain shadow-xs"
              />
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No businesses match your search
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Try clearing your search keyword or switching to another business
                category.
              </p>
              <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
                <Link
                  href="/marketplace"
                  className={buttonStyles({
                    variant: "outline",
                    pill: true,
                    className: "w-full bg-white sm:w-auto",
                  })}
                >
                  View All Categories
                </Link>
                <Link
                  href="/member/businesses"
                  className={`${ORANGE_CTA_CLASSES} w-full sm:w-auto`}
                >
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>List Your Business</span>
                </Link>
              </div>
            </div>
          )
        ) : (
          <div className="space-y-8">
            {featuredBusinesses.length > 0 && (
              <section aria-labelledby="featured-businesses-heading" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    id="featured-businesses-heading"
                    className="flex items-center gap-2 font-display text-xl font-bold text-[#1C4425]"
                  >
                    <Sparkles className="size-5 text-[#D64215]" aria-hidden="true" />
                    <span>Featured Youth Businesses</span>
                  </h2>
                  <span className="rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-bold text-[#6D4E0E]">
                    {featuredBusinesses.length}{" "}
                    {featuredBusinesses.length === 1 ? "business" : "businesses"}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
                  <RevealGroup holdDelay={55}>
                    {featuredBusinesses.map((biz) => (
                      <BusinessCard key={`featured-${biz.id}`} business={biz} />
                    ))}
                  </RevealGroup>
                </div>
              </section>
            )}

            <section aria-labelledby="all-businesses-heading" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="all-businesses-heading"
                  className="font-display text-xl font-bold text-[#1C4425]"
                >
                  {category
                    ? BUSINESS_CATEGORY_LABELS[category]
                    : "All Published Businesses"}
                </h2>
                <p role="status" className="text-sm font-semibold text-muted">
                  {allBusinesses.length}{" "}
                  {allBusinesses.length === 1 ? "business" : "businesses"}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
                <RevealGroup holdDelay={55}>
                  {allBusinesses.map((biz) => (
                    <BusinessCard key={biz.id} business={biz} />
                  ))}
                </RevealGroup>
              </div>
            </section>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
