import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Briefcase,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  PlusCircle,
  Sparkles,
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
  StatusBadge,
  StickerBadge,
} from "@/components/ui";
import {
  formatDate,
  isDeadlinePassed,
  OPPORTUNITY_CATEGORY_LABELS,
} from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Opportunities",
  description:
    "Explore verified jobs, internships, scholarships, grants, vocational training, and volunteering opportunities for Trademore Estate, Ubani, Umuahia youth.",
};

const WORK_MODE_LABELS: Record<string, string> = {
  onsite: "On-site",
  remote: "Remote",
  hybrid: "Hybrid",
};

const ORANGE_CTA_CLASSES =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#D64215] px-5 py-2.5 text-sm sm:text-base font-semibold text-white shadow-xs transition-[background-color,transform] duration-150 ease-out hover:bg-[#B8350E] active:bg-[#9E2E0C] motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FEB835] select-none cursor-pointer";

interface OpportunitiesSearchParams {
  q?: string;
  category?: string;
  work_mode?: string;
  location?: string;
  show_closed?: string;
}

function sanitizeOrFilterTerm(raw: string): string {
  return raw.replace(/[,()*]/g, " ").trim();
}

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<OpportunitiesSearchParams>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const category =
    params.category && params.category in OPPORTUNITY_CATEGORY_LABELS
      ? params.category
      : "";
  const workMode =
    params.work_mode && params.work_mode in WORK_MODE_LABELS
      ? params.work_mode
      : "";
  const location = (params.location ?? "").trim();
  const showClosed = params.show_closed === "1" || params.show_closed === "true";

  const [shellData, supabase] = await Promise.all([
    getPublicShellData(),
    createClient(),
  ]);

  let oppQuery = supabase
    .from("opportunities")
    .select("*")
    .in("status", showClosed ? ["published", "closed"] : ["published"])
    .order("is_featured", { ascending: false })
    .order("deadline", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (category) {
    oppQuery = oppQuery.eq("category", category);
  }
  if (workMode) {
    oppQuery = oppQuery.eq("work_mode", workMode);
  }
  if (location) {
    oppQuery = oppQuery.ilike("location", `%${location}%`);
  }
  if (q) {
    const safeQ = sanitizeOrFilterTerm(q);
    if (safeQ) {
      oppQuery = oppQuery.or(
        `title.ilike.%${safeQ}%,organisation.ilike.%${safeQ}%,description.ilike.%${safeQ}%,location.ilike.%${safeQ}%`,
      );
    }
  }

  const savedPromise = shellData.user
    ? supabase
        .from("saved_opportunities")
        .select("opportunity_id")
        .eq("user_id", shellData.user.id)
    : Promise.resolve({ data: null });

  const [{ data: opportunities, error }, { data: savedRows }] = await Promise.all([
    oppQuery,
    savedPromise,
  ]);

  const savedIds = new Set((savedRows ?? []).map((row) => row.opportunity_id));
  const allRows = opportunities ?? [];

  const visibleOpportunities = showClosed
    ? allRows
    : allRows.filter(
        (item) => item.status !== "closed" && !isDeadlinePassed(item.deadline),
      );
  const hiddenClosedCount = allRows.length - visibleOpportunities.length;

  const hasActiveFilters = Boolean(q || category || workMode || location || showClosed);
  const hasSecondaryFilters = Boolean(q || workMode || location || showClosed);

  const workModeOptions = Object.entries(WORK_MODE_LABELS).map(([value, label]) => ({
    value,
    label,
  }));

  const showClosedParams = new URLSearchParams();
  if (q) showClosedParams.set("q", q);
  if (category) showClosedParams.set("category", category);
  if (workMode) showClosedParams.set("work_mode", workMode);
  if (location) showClosedParams.set("location", location);
  showClosedParams.set("show_closed", "1");

  const buildCategoryHref = (nextCategory: string) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (nextCategory) sp.set("category", nextCategory);
    if (workMode) sp.set("work_mode", workMode);
    if (location) sp.set("location", location);
    if (showClosed) sp.set("show_closed", "1");
    const qs = sp.toString();
    return qs ? `/opportunities?${qs}` : "/opportunities";
  };

  const resetHref = category ? `/opportunities?category=${category}` : "/opportunities";

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-3.5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Compact Mobile App Header / Desktop Hero */}
        <header className="relative overflow-hidden rounded-2xl bg-[#1C4425] px-4 py-3 text-white shadow-xs sm:rounded-3xl sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 hidden size-56 rounded-full bg-[#93D35C]/15 blur-2xl sm:block"
          />

          {/* Mobile 1-Row App Top Bar */}
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <h1 className="min-w-0 truncate font-display text-xl font-extrabold tracking-tight text-white">
              Opportunities
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <SearchFilterBar
                mode="trigger-only"
                triggerVariant="dark"
                action="/opportunities"
                title="Search & Filter Opportunities"
                searchValue={q}
                searchPlaceholder="Title, skill, organisation..."
                searchLabel="Search keyword"
                hiddenFields={category ? [{ name: "category", value: category }] : []}
                selects={[
                  {
                    name: "work_mode",
                    label: "Work mode",
                    value: workMode,
                    options: [
                      { value: "", label: "All work modes" },
                      ...workModeOptions,
                    ],
                  },
                ]}
                textInputs={[
                  {
                    name: "location",
                    label: "Location",
                    value: location,
                    placeholder: "e.g. Umuahia, Remote",
                  },
                ]}
                checkboxes={[
                  {
                    name: "show_closed",
                    label: "Include closed & expired",
                    checked: showClosed,
                  },
                ]}
                resetHref={resetHref}
                submitLabel="Apply Filters"
              />
              <Link
                href="/member/opportunities"
                aria-label="Submit an opportunity"
                className="inline-flex size-11 items-center justify-center rounded-xl bg-[#D64215] text-white transition-colors hover:bg-[#B8350E] focus-visible:outline-white"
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
                Careers &amp; Grants
              </StickerBadge>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white lg:text-4xl">
                Youth Opportunities
              </h1>

              <p className="max-w-2xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
                Verified jobs, internships, scholarships, and skills training curated for
                Abia State &amp; remote youth talent.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/member/opportunities" className={ORANGE_CTA_CLASSES}>
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>Submit an Opportunity</span>
                </Link>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="w-48 overflow-hidden rounded-2xl border border-white/15 bg-[#F1F8E7] p-2 shadow-sm">
                <Image
                  src="/illustrations/hub-opportunities.jpg"
                  alt=""
                  width={360}
                  height={270}
                  className="h-auto w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* Quick Category Filter Pills */}
        <nav aria-label="Opportunity categories" className="min-w-0">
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
            {Object.entries(OPPORTUNITY_CATEGORY_LABELS).map(([key, label]) => {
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

        {/* Desktop Inline Search & Filter (Category pills above replace redundant dropdown) */}
        <SearchFilterBar
          mode="desktop-inline"
          action="/opportunities"
          title="Filter opportunities"
          searchValue={q}
          searchPlaceholder="Title, skill, organisation..."
          searchLabel="Search keyword"
          hiddenFields={category ? [{ name: "category", value: category }] : []}
          selects={[
            {
              name: "work_mode",
              label: "Work mode",
              value: workMode,
              options: [
                { value: "", label: "All work modes" },
                ...workModeOptions,
              ],
            },
          ]}
          textInputs={[
            {
              name: "location",
              label: "Location",
              value: location,
              placeholder: "Location (e.g. Umuahia)",
            },
          ]}
          checkboxes={[
            {
              name: "show_closed",
              label: "Include closed & expired opportunities",
              checked: showClosed,
            },
          ]}
          resetHref={resetHref}
          submitLabel="Filter"
        />

        {/* Slim Utility Bar: Only shown when secondary filters are active or closed items are hidden */}
        {(hasSecondaryFilters || (hiddenClosedCount > 0 && !showClosed)) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            {hasSecondaryFilters ? (
              <Link
                href="/opportunities"
                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#DCE7D8] bg-white px-3 font-semibold text-[#B5340E] hover:bg-[#FFF1EB]"
              >
                <X className="size-3.5" aria-hidden="true" />
                <span>Clear filters</span>
              </Link>
            ) : (
              <span />
            )}

            {hiddenClosedCount > 0 && !showClosed && (
              <Link
                href={`/opportunities?${showClosedParams.toString()}`}
                className="inline-flex min-h-9 items-center font-semibold text-[#B8350E] hover:underline"
              >
                Show closed/expired ({hiddenClosedCount})
              </Link>
            )}
          </div>
        )}

        {/* Directory Listing */}
        {error ? (
          <EmptyState
            icon={<Briefcase className="size-6" />}
            title="Unable to load opportunities right now"
            description="Please refresh the page or try again in a moment."
          />
        ) : visibleOpportunities.length === 0 ? (
          !hasActiveFilters ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#DCE7D8] bg-[#F1F8E7]/60 px-5 py-10 text-center sm:px-8 sm:py-12">
              <Image
                src="/illustrations/hub-opportunities.jpg"
                alt=""
                width={480}
                height={360}
                className="mb-5 h-auto w-full max-w-[180px] rounded-2xl object-contain shadow-xs"
              />
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No active opportunities published yet
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Verified TPYA members can submit relevant jobs, scholarships, grants, or
                training programmes for Trademore Estate youth.
              </p>
              <div className="mt-5 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
                {hiddenClosedCount > 0 && !showClosed && (
                  <Link
                    href={`/opportunities?${showClosedParams.toString()}`}
                    className={buttonStyles({
                      variant: "secondary",
                      pill: true,
                      className: "w-full sm:w-auto",
                    })}
                  >
                    Include Closed ({hiddenClosedCount})
                  </Link>
                )}
                <Link
                  href="/member/opportunities"
                  className={`${ORANGE_CTA_CLASSES} w-full sm:w-auto`}
                >
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>Submit an Opportunity</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#F2C7B8] bg-[#FFF4EE]/70 px-5 py-10 text-center sm:px-8 sm:py-12">
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No matching opportunities found
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Try broadening your keywords, switching category, or including closed
                listings.
              </p>
              <div className="mt-5 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
                <Link
                  href="/opportunities"
                  className={buttonStyles({
                    variant: "outline",
                    pill: true,
                    className: "w-full bg-white sm:w-auto",
                  })}
                >
                  Clear Filters
                </Link>
                {hiddenClosedCount > 0 && !showClosed && (
                  <Link
                    href={`/opportunities?${showClosedParams.toString()}`}
                    className={buttonStyles({
                      variant: "secondary",
                      pill: true,
                      className: "w-full sm:w-auto",
                    })}
                  >
                    Include Closed ({hiddenClosedCount})
                  </Link>
                )}
              </div>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleOpportunities.map((item) => {
              const expired = isDeadlinePassed(item.deadline);
              const isClosed = item.status === "closed" || expired;
              const isSaved = savedIds.has(item.id);
              const categoryLabel =
                OPPORTUNITY_CATEGORY_LABELS[item.category] ?? item.category;
              const workModeLabel =
                WORK_MODE_LABELS[item.work_mode] ?? item.work_mode;

              return (
                <Card
                  key={item.id}
                  interactive
                  className={[
                    "tpya-stretched-card group flex flex-col justify-between overflow-hidden rounded-2xl bg-white",
                    item.is_featured
                      ? "border-[#FEB835] ring-1 ring-[#FEB835]/35"
                      : "border-[#DCE7D8]",
                  ].join(" ")}
                >
                  <div className="min-w-0">
                    <CardHeader className="space-y-2 pb-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="forest"
                          className="border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
                        >
                          {categoryLabel}
                        </Badge>
                        <Badge variant="neutral">{workModeLabel}</Badge>
                        {item.is_featured && (
                          <Badge
                            variant="gold"
                            className="border-[#FEB835] bg-[#FFF4D6] text-[#6D4E0E]"
                          >
                            <Sparkles className="size-3" aria-hidden="true" />
                            <span>Featured</span>
                          </Badge>
                        )}
                        {item.is_demo && <Badge variant="warning">Sample</Badge>}
                        {isClosed && (
                          <StatusBadge
                            status="closed"
                            labelOverride={
                              expired && item.status !== "closed"
                                ? "Expired"
                                : "Closed"
                            }
                          />
                        )}
                        {isSaved && <Badge variant="success">Saved</Badge>}
                      </div>

                      <div className="space-y-0.5">
                        <CardTitle className="text-base break-words text-[#1C4425] sm:text-lg">
                          <Link
                            href={`/opportunities/${item.slug}`}
                            className="card-link hover:underline"
                          >
                            {item.title}
                          </Link>
                        </CardTitle>
                        <p className="text-xs font-semibold text-[#B8350E] sm:text-sm">
                          {item.organisation}
                        </p>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-2.5 pt-2.5">
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                        {item.description}
                      </p>

                      <div className="flex items-end justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted">
                        <div className="min-w-0 space-y-1">
                          <p className="flex items-center gap-1.5 truncate">
                            <MapPin
                              className="size-3.5 shrink-0 text-[#1C4425]"
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium text-[#1C4425]">
                              {item.location || "Trademore Estate, Ubani"}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5 truncate">
                            <Clock
                              className="size-3.5 shrink-0 text-[#B8350E]"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {item.deadline
                                ? `Closes ${formatDate(item.deadline)}`
                                : "Rolling deadline"}
                            </span>
                          </p>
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
            })}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
