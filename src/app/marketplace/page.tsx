import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  PlusCircle,
  Sparkles,
  Store,
  X,
} from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import {
  Badge,
  buttonStyles,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  SearchFilterBar,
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
        "tpya-stretched-card group flex flex-col justify-between overflow-hidden rounded-2xl bg-white",
        business.is_featured
          ? "border-[#FEB835] ring-1 ring-[#FEB835]/35"
          : "border-[#DCE7D8]",
      ].join(" ")}
    >
      <div className="min-w-0">
        <div className="relative h-32 w-full overflow-hidden border-b border-[#DCE7D8] bg-[#F1F8E7] sm:h-40">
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
              <div className="flex size-12 items-center justify-center rounded-2xl border border-[#DCE7D8] bg-white font-display text-base font-extrabold text-[#1C4425] shadow-xs sm:size-14 sm:text-lg">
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
              <Store className="size-10 text-[#1C4425]/15" aria-hidden="true" />
            </div>
          )}

          {business.cover_url && business.logo_url && (
            <div className="absolute bottom-2 left-3 size-11 overflow-hidden rounded-xl border-2 border-white bg-white shadow-sm sm:size-12">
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

        <CardHeader className="space-y-2 pt-3.5 pb-0 sm:pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="forest"
              className="border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
            >
              {categoryLabel}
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
          <CardTitle className="text-base break-words text-[#1C4425] sm:text-lg">
            <Link
              href={`/marketplace/${business.slug}`}
              className="card-link hover:underline"
            >
              {business.name}
            </Link>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-2.5 pt-2">
          <p className="line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
            {business.description}
          </p>

          <div className="flex items-end justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted">
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-1.5 truncate">
                <MapPin
                  className="size-3.5 shrink-0 text-[#1C4425]"
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-[#1C4425]">
                  {business.service_area || "Trademore Estate, Ubani"}
                </span>
              </p>
              {business.opening_hours && (
                <p className="flex items-center gap-1.5 truncate">
                  <Clock
                    className="size-3.5 shrink-0 text-[#1C4425]"
                    aria-hidden="true"
                  />
                  <span className="truncate">{business.opening_hours}</span>
                </p>
              )}
            </div>

            <ChevronRight
              aria-hidden="true"
              className="size-4.5 shrink-0 text-[#1C4425] transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </div>
        </CardContent>
      </div>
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
  const hasActiveFilters = Boolean(q || category);

  const buildCategoryHref = (catKey: string) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (catKey) sp.set("category", catKey);
    const qs = sp.toString();
    return qs ? `/marketplace?${qs}` : "/marketplace";
  };

  const resetHref = category ? `/marketplace?category=${category}` : "/marketplace";

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-3.5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Compact Mobile App Header / Desktop Hero */}
        <header className="relative overflow-hidden rounded-2xl border border-[#DCE7D8] bg-gradient-to-br from-[#F1F8E7] via-[#E5F0D5] to-[#FFF4EE] px-4 py-3 sm:rounded-3xl sm:p-7">
          {/* Mobile 1-Row App Top Bar */}
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <h1 className="min-w-0 truncate font-display text-xl font-extrabold tracking-tight text-[#1C4425]">
              Marketplace
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <SearchFilterBar
                mode="trigger-only"
                triggerVariant="light"
                action="/marketplace"
                title="Search Marketplace"
                searchValue={q}
                searchPlaceholder="Business name, tailoring, catering..."
                searchLabel="Search businesses or services"
                hiddenFields={category ? [{ name: "category", value: category }] : []}
                resetHref={resetHref}
                submitLabel="Search"
              />
              <Link
                href="/member/businesses"
                aria-label="List your business"
                className="inline-flex size-11 items-center justify-center rounded-xl bg-[#D64215] text-white transition-colors hover:bg-[#B8350E] focus-visible:outline-[#1C4425]"
              >
                <Plus className="size-5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Desktop Hero */}
          <div className="relative hidden gap-6 sm:grid lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="min-w-0 space-y-3">
              <StickerBadge
                variant="orange"
                tilt="left"
                className="bg-[#D64215] text-white"
              >
                Buy Youth Local
              </StickerBadge>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1C4425] lg:text-4xl">
                Youth Marketplace
              </h1>

              <p className="max-w-2xl font-sans text-sm leading-relaxed text-[#385346] sm:text-base">
                Support verified youth entrepreneurs, artisans, and service providers
                across Trademore Estate &amp; Abia State.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/member/businesses" className={ORANGE_CTA_CLASSES}>
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>List Your Business</span>
                </Link>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="w-48 overflow-hidden rounded-2xl border border-[#DCE7D8] bg-white p-2 shadow-sm">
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

        <div className="space-y-3 sm:space-y-4">
          <SearchFilterBar
            mode="desktop-inline"
            action="/marketplace"
            title="Search marketplace businesses"
            searchValue={q}
            searchPlaceholder="Business name, tailoring, catering, repairs..."
            searchLabel="Search businesses or services"
            hiddenFields={category ? [{ name: "category", value: category }] : []}
            resetHref={resetHref}
            submitLabel="Search"
          />

          <nav aria-label="Business categories" className="min-w-0">
            <div
              data-nowrap="true"
              className="-mx-3 flex flex-nowrap items-center gap-2 overflow-x-auto snap-x snap-mandatory px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
            >
              <Link
                href={buildCategoryHref("")}
                aria-current={!category ? "page" : undefined}
                className={[
                  "snap-start shrink-0 inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-11 sm:px-4 sm:text-sm",
                  !category
                    ? "border-[#D64215] bg-[#D64215] text-white shadow-xs"
                    : "border-[#DCE7D8] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
                ].join(" ")}
              >
                All
              </Link>
              {Object.entries(BUSINESS_CATEGORY_LABELS).map(([key, label]) => {
                const active = category === key;
                return (
                  <Link
                    key={key}
                    href={buildCategoryHref(key)}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "snap-start shrink-0 inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-11 sm:px-4 sm:text-sm",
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

          {q && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE7D8] bg-white px-3 py-2 text-xs sm:hidden">
              <span className="truncate font-medium text-[#1C4425]">
                Search: &ldquo;{q}&rdquo;
              </span>
              <Link
                href={resetHref}
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[#FFF1EB] px-2.5 font-semibold text-[#B5340E]"
              >
                <X className="size-3.5" aria-hidden="true" />
                <span>Clear</span>
              </Link>
            </div>
          )}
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
                className="mb-5 h-auto w-full max-w-[180px] rounded-2xl object-contain shadow-xs"
              />
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No youth businesses published yet
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Verified TPYA members can register and publish their business profile and
                service catalogue for Trademore Estate, Ubani, Umuahia residents.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link href="/member/businesses" className={ORANGE_CTA_CLASSES}>
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>List Your Business</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#F2C7B8] bg-[#FFF4EE]/70 px-5 py-10 text-center sm:px-8 sm:py-12">
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No businesses match your search
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Try clearing your search keyword or switching to another business
                category.
              </p>
              <div className="mt-5 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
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
          <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {allBusinesses.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
