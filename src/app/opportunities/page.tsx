import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Briefcase,
  Clock,
  MapPin,
  PlusCircle,
  Search,
  Sparkles,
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
  Select,
  SparkAccent,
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

  const categoryOptions = Object.entries(OPPORTUNITY_CATEGORY_LABELS).map(
    ([value, label]) => ({ value, label }),
  );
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

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6 sm:py-8">
        {/* Vibrant Color-Blocked Hero Header */}
        <header className="relative overflow-hidden rounded-3xl bg-[#1C4425] p-5 text-white shadow-sm sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 size-56 rounded-full bg-[#93D35C]/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/3 size-48 rounded-full bg-[#D64215]/20 blur-2xl"
          />

          <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <StickerBadge
                  variant="orange"
                  tilt="left"
                  className="bg-[#D64215] text-white"
                >
                  Careers &amp; Grants
                </StickerBadge>
              </div>

              <div className="flex items-start gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  <AnimatedHeading text="Youth Opportunities" />
                </h1>
                <SparkAccent color="lime" className="-mt-1 size-6 sm:size-7" />
              </div>

              <p className="max-w-2xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
                Verified jobs, internships, scholarships, and skills training curated for
                Abia State &amp; remote youth talent.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/member/opportunities"
                  className={`${ORANGE_CTA_CLASSES} w-full sm:w-auto`}
                >
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>Submit an Opportunity</span>
                </Link>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="w-52 overflow-hidden rounded-2xl border border-white/15 bg-[#F1F8E7] p-2 shadow-sm">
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
              All Opportunities
            </Link>
            {Object.entries(OPPORTUNITY_CATEGORY_LABELS).map(([key, label]) => {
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

        {/* Search & Filter Drawer Card */}
        <search aria-label="Filter opportunities">
          <form
            method="GET"
            action="/opportunities"
            className="space-y-4 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/75 p-4 sm:p-5"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <FormField id="opp-q" label="Search keyword">
                <Input
                  id="opp-q"
                  name="q"
                  type="search"
                  defaultValue={q}
                  placeholder="Title, skill, organisation..."
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                />
              </FormField>

              <FormField id="opp-category" label="Category">
                <Select
                  id="opp-category"
                  name="category"
                  defaultValue={category}
                  placeholder="All categories"
                  options={categoryOptions}
                />
              </FormField>

              <FormField id="opp-work-mode" label="Work mode">
                <Select
                  id="opp-work-mode"
                  name="work_mode"
                  defaultValue={workMode}
                  placeholder="All work modes"
                  options={workModeOptions}
                />
              </FormField>

              <FormField id="opp-location" label="Location">
                <Input
                  id="opp-location"
                  name="location"
                  type="text"
                  defaultValue={location}
                  placeholder="e.g. Umuahia, Remote"
                />
              </FormField>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#DCE7D8] pt-3 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="opp-show-closed"
                className="inline-flex min-h-11 cursor-pointer select-none items-center gap-2.5 text-sm font-medium text-[#1C4425]"
              >
                <input
                  id="opp-show-closed"
                  name="show_closed"
                  type="checkbox"
                  value="1"
                  defaultChecked={showClosed}
                  className="size-5 cursor-pointer rounded border-border accent-[#D64215]"
                />
                <span>Include closed &amp; expired opportunities</span>
              </label>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="submit"
                  variant="primary"
                  pill
                  className="w-full sm:w-auto"
                >
                  <Search className="size-4 shrink-0" aria-hidden="true" />
                  <span>Apply Filters</span>
                </Button>
                {hasActiveFilters && (
                  <Link
                    href="/opportunities"
                    className={buttonStyles({
                      variant: "outline",
                      pill: true,
                      className: "w-full bg-white sm:w-auto",
                    })}
                  >
                    Reset
                  </Link>
                )}
              </div>
            </div>
          </form>
        </search>

        {/* Results Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <p role="status">
            Showing{" "}
            <span className="font-bold text-[#1C4425]">
              {visibleOpportunities.length}
            </span>{" "}
            {visibleOpportunities.length === 1 ? "opportunity" : "opportunities"}
            {showClosed ? " (including closed & expired)" : " (active)"}
          </p>
          {hiddenClosedCount > 0 && !showClosed && (
            <Link
              href={`/opportunities?${showClosedParams.toString()}`}
              className="inline-flex min-h-11 items-center font-semibold text-[#B8350E] hover:underline"
            >
              Show {hiddenClosedCount} closed/expired{" "}
              {hiddenClosedCount === 1 ? "listing" : "listings"}
            </Link>
          )}
        </div>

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
                className="mb-5 h-auto w-full max-w-[210px] rounded-2xl object-contain shadow-xs"
              />
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No active opportunities published yet
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Verified TPYA members can submit relevant jobs, scholarships, grants, or
                training programmes for Trademore Estate youth.
              </p>
              <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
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
              <Image
                src="/illustrations/empty-governance.jpg"
                alt=""
                width={480}
                height={360}
                className="mb-5 h-auto w-full max-w-[190px] rounded-2xl object-contain shadow-xs"
              />
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No matching opportunities found
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Try broadening your keywords, switching category, or including closed
                listings.
              </p>
              <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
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
                <Link
                  href="/member/opportunities"
                  className={`${ORANGE_CTA_CLASSES} w-full sm:w-auto`}
                >
                  <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span>Submit an Opportunity</span>
                </Link>
              </div>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
            <RevealGroup holdDelay={55}>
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
                      "flex flex-col justify-between overflow-hidden rounded-2xl bg-white",
                      item.is_featured
                        ? "border-[#FEB835] ring-1 ring-[#FEB835]/35"
                        : "border-[#DCE7D8]",
                    ].join(" ")}
                  >
                    <div className="min-w-0">
                      <CardHeader className="space-y-2.5">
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

                        <div className="space-y-1">
                          <CardTitle className="break-words text-[#1C4425]">
                            {item.title}
                          </CardTitle>
                          <p className="text-sm font-semibold text-[#B8350E]">
                            {item.organisation}
                          </p>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-3.5 pt-3">
                        <p className="line-clamp-3 text-sm leading-relaxed text-muted">
                          {item.description}
                        </p>

                        <dl className="space-y-2 rounded-xl bg-[#F1F8E7]/70 p-3 text-xs sm:text-sm text-muted">
                          <div className="flex items-start gap-2">
                            <dt className="sr-only">Location</dt>
                            <MapPin
                              className="mt-0.5 size-4 shrink-0 text-[#1C4425]"
                              aria-hidden="true"
                            />
                            <dd className="min-w-0 break-words font-medium text-[#1C4425]">
                              {item.location || "Trademore Estate, Ubani, Umuahia"}
                            </dd>
                          </div>
                          <div className="flex items-start gap-2">
                            <dt className="sr-only">Application deadline</dt>
                            <Clock
                              className="mt-0.5 size-4 shrink-0 text-[#B8350E]"
                              aria-hidden="true"
                            />
                            <dd className="min-w-0 break-words">
                              <span className="font-semibold text-[#1C4425]">
                                Deadline:
                              </span>{" "}
                              {item.deadline
                                ? formatDate(item.deadline)
                                : "Rolling / No fixed deadline"}
                            </dd>
                          </div>
                        </dl>
                      </CardContent>
                    </div>

                    <CardFooter className="pt-1">
                      {isClosed ? (
                        <Link
                          href={`/opportunities/${item.slug}`}
                          className={buttonStyles({
                            variant: "outline",
                            fullWidth: true,
                            pill: true,
                          })}
                        >
                          View Closed Listing
                        </Link>
                      ) : (
                        <Link
                          href={`/opportunities/${item.slug}`}
                          className={`${ORANGE_CTA_CLASSES} w-full`}
                        >
                          View Details &amp; Apply
                        </Link>
                      )}
                    </CardFooter>
                  </Card>
                );
              })}
            </RevealGroup>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
