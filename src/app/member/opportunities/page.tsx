import Link from "next/link";
import { Bookmark, Briefcase, ExternalLink, MapPin, Plus, X } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  formatDate,
  isDeadlinePassed,
} from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { SaveOpportunityButton } from "@/components/member/SaveOpportunityButton";
import { OpportunitySubmitForm } from "@/components/member/OpportunitySubmitForm";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  MobileSheetDialog,
  SearchFilterBar,
  StatusBadge,
  ToastBanner,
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

  const [{ data: opportunities }, { data: savedRows }, { data: mySubmissions }] =
    await Promise.all([
      oppsQuery,
      supabase
        .from("saved_opportunities")
        .select("opportunity_id")
        .eq("user_id", ctx.user.id),
      supabase
        .from("opportunities")
        .select("id, title, organisation, category, status, rejection_reason, created_at")
        .eq("submitted_by", ctx.user.id)
        .order("created_at", { ascending: false }),
    ]);

  const savedSet = new Set((savedRows ?? []).map((row) => row.opportunity_id));
  const canSubmitOpportunity =
    ctx.isVerifiedMember || ctx.permissions.includes("opportunities.moderate");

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
    <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
      <MemberPageHeader
        title="Opportunities"
        description="Explore verified jobs, internships, scholarships, and grants, or share legitimate opportunities with Trademore youth."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Opportunities" },
        ]}
        actions={
          <>
            <SearchFilterBar
              mode="trigger-only"
              triggerClassName="sm:hidden"
              action="/member/opportunities"
              title="Filter Opportunities"
              searchValue={searchQuery}
              searchPlaceholder="Search jobs, grants, orgs..."
              searchLabel="Search opportunities"
              selects={filterSelects}
              resetHref="/member/opportunities"
              submitLabel="Apply"
            />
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
            <MobileSheetDialog
              title="Submit an Opportunity"
              triggerLabel="Submit an opportunity"
              triggerContent={
                <>
                  <Plus className="size-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Submit</span>
                </>
              }
              triggerClassName="rounded-full bg-[#D64215] px-3 text-xs font-semibold text-white hover:bg-[#B8350E] sm:px-4 sm:text-sm"
            >
              {canSubmitOpportunity ? (
                <OpportunitySubmitForm />
              ) : (
                <ToastBanner
                  variant="info"
                  title="Verified Membership Required"
                  message="Opportunity submissions are enabled once your TPYA membership is verified to keep listings trustworthy."
                  action={
                    <Link
                      href="/member/membership"
                      className={buttonStyles({ variant: "outline", size: "sm" })}
                    >
                      Check Membership Status
                    </Link>
                  }
                />
              )}
            </MobileSheetDialog>
          </>
        }
      />

      <SearchFilterBar
        mode="desktop-inline"
        action="/member/opportunities"
        title="Filter opportunities"
        searchValue={searchQuery}
        searchPlaceholder="Search jobs, grants, orgs..."
        searchLabel="Search opportunities"
        selects={filterSelects}
        resetHref="/member/opportunities"
        submitLabel="Filter"
      />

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

      {/* Collapsible My Submitted Opportunities Tracker (only when submissions exist) */}
      {mySubmissions && mySubmissions.length > 0 && (
        <Card className="rounded-2xl">
          <CardContent className="p-4 sm:p-5">
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 font-display text-sm font-bold text-[#1C4425] sm:text-base">
                <span>My Submitted Opportunities ({mySubmissions.length})</span>
              </summary>
              <ul className="mt-3 space-y-2.5">
                {mySubmissions.map((item) => (
                  <li
                    key={item.id}
                    className="space-y-2 rounded-xl border border-border bg-canvas p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-display text-sm font-semibold text-ink sm:text-base">
                          {item.title}
                        </p>
                        <p className="text-xs text-muted">
                          {item.organisation} ·{" "}
                          {OPPORTUNITY_CATEGORY_LABELS[item.category] ?? item.category} · Submitted{" "}
                          {formatDate(item.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                    {item.rejection_reason && (
                      <p className="rounded-lg border border-[#f5b8b8] bg-[#fef2f2] px-3 py-2 text-xs text-[#991b1b]">
                        Moderator Note: {item.rejection_reason}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
