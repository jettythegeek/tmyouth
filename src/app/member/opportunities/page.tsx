import Link from "next/link";
import { Bookmark, Briefcase, ExternalLink, MapPin, X } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  formatDate,
  isDeadlinePassed,
} from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { SaveOpportunityButton } from "@/components/member/SaveOpportunityButton";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SearchFilterGroup,
  SearchFilterPanel,
  SearchToggleButton,
  buttonStyles,
} from "@/components/ui";

export default async function MemberOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; work_mode?: string; q?: string }>;
}) {
  const ctx = await requireAuth("/member/opportunities");
  const params = await searchParams;
  const supabase = await createClient();

  const categoryFilter = params.category?.trim() || "";
  const workModeFilter = params.work_mode?.trim() || "";
  const searchQuery = params.q?.trim() || "";

  let oppsQuery = supabase
    .from("opportunities")
    .select("*")
    .eq("status", "published")
    .order("is_featured", { ascending: false })
    .order("published_at", { ascending: false });

  if (categoryFilter && categoryFilter in OPPORTUNITY_CATEGORY_LABELS) {
    oppsQuery = oppsQuery.eq("category", categoryFilter);
  }
  if (workModeFilter && ["onsite", "remote", "hybrid"].includes(workModeFilter)) {
    oppsQuery = oppsQuery.eq("work_mode", workModeFilter);
  }
  if (searchQuery) {
    oppsQuery = oppsQuery.or(
      `title.ilike.%${searchQuery}%,organisation.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`,
    );
  }

  const [{ data: opportunities }, { data: savedRows }] = await Promise.all([
    oppsQuery,
    supabase
      .from("saved_opportunities")
      .select("opportunity_id")
      .eq("user_id", ctx.user.id),
  ]);

  const savedSet = new Set((savedRows ?? []).map((row) => row.opportunity_id));
  const hasFilters = Boolean(categoryFilter || workModeFilter || searchQuery);

  const filterSelects = [
    {
      name: "category",
      label: "Category",
      value: categoryFilter,
      options: [
        { value: "", label: "All Categories" },
        ...Object.entries(OPPORTUNITY_CATEGORY_LABELS).map(([value, label]) => ({
          value,
          label,
        })),
      ],
    },
    {
      name: "work_mode",
      label: "Work Mode",
      value: workModeFilter,
      options: [
        { value: "", label: "All Work Modes" },
        { value: "onsite", label: "Onsite" },
        { value: "remote", label: "Remote" },
        { value: "hybrid", label: "Hybrid" },
      ],
    },
  ];

  return (
    <SearchFilterGroup
      action="/member/opportunities"
      title="Filter Opportunities"
      searchValue={searchQuery}
      searchPlaceholder="Search jobs, grants, orgs..."
      searchLabel="Search opportunities"
      selects={filterSelects}
      resetHref="/member/opportunities"
      submitLabel="Filter"
    >
      <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
        <MemberPageHeader
          title="Opportunities"
          description="Explore verified jobs, internships, scholarships, and grants curated for Trademore youth."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Opportunities" },
          ]}
          actions={
            <>
              <SearchToggleButton variant="light" />
              <Link
                href="/member/saved-opportunities"
                aria-label={`Saved opportunities (${savedSet.size})`}
                className={buttonStyles({
                  variant: "outline",
                  size: "sm",
                  className: "px-2.5 sm:px-3.5",
                })}
              >
                <Bookmark className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Saved</span>
                {savedSet.size > 0 && (
                  <span className="text-xs font-bold">({savedSet.size})</span>
                )}
              </Link>
            </>
          }
        />

        <SearchFilterPanel />

        {hasFilters && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs sm:hidden">
            <span className="truncate font-medium text-[#1C4425]">
              Filtered
              {[
                searchQuery ? `"${searchQuery}"` : null,
                categoryFilter ? OPPORTUNITY_CATEGORY_LABELS[categoryFilter] : null,
                workModeFilter || null,
              ]
                .filter(Boolean)
                .join(" · ")
                ? `: ${[
                    searchQuery ? `"${searchQuery}"` : null,
                    categoryFilter ? OPPORTUNITY_CATEGORY_LABELS[categoryFilter] : null,
                    workModeFilter || null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}`
                : ""}
            </span>
            <Link
              href="/member/opportunities"
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[#FFF1EB] px-2.5 font-semibold text-[#B5340E]"
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Link>
          </div>
        )}

        {/* Active Opportunities */}
        {!opportunities || opportunities.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="size-6" />}
            title="No active opportunities found"
            description="Adjust your filters or check back soon for newly curated youth opportunities."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
            {opportunities.map((opp) => {
              const deadlineClosed = isDeadlinePassed(opp.deadline);
              return (
                <Card key={opp.id} className="flex flex-col justify-between rounded-2xl">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="forest">
                        {OPPORTUNITY_CATEGORY_LABELS[opp.category] ?? opp.category}
                      </Badge>
                      <Badge variant="neutral">{opp.work_mode}</Badge>
                      {deadlineClosed && <Badge variant="danger">Deadline Passed</Badge>}
                    </div>
                    <CardTitle className="pt-1 text-base sm:text-lg">{opp.title}</CardTitle>
                    <CardDescription>{opp.organisation}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-2">
                    <p className="text-xs sm:text-sm text-ink/90 line-clamp-2 leading-relaxed">
                      {opp.description}
                    </p>

                    <div className="space-y-1 text-xs text-muted">
                      {opp.location && (
                        <p className="inline-flex items-start gap-1.5">
                          <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 break-words">{opp.location}</span>
                        </p>
                      )}
                      <p>
                        Deadline:{" "}
                        <span className="font-medium text-ink">
                          {opp.deadline ? formatDate(opp.deadline) : "Rolling / Open"}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <SaveOpportunityButton
                        opportunityId={opp.id}
                        initialSaved={savedSet.has(opp.id)}
                        className="flex-1 sm:flex-none"
                      />
                      {opp.application_url && (
                        <a
                          href={opp.application_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={buttonStyles({
                            variant: "primary",
                            size: "sm",
                            className: "flex-1 sm:flex-none",
                          })}
                        >
                          <span>Apply</span>
                          <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </SearchFilterGroup>
  );
}
