import Link from "next/link";
import { Briefcase, ExternalLink, MapPin } from "@/components/icons";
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
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Opportunities Hub"
        description="Explore verified jobs, internships, scholarships, and grants, or share legitimate opportunities with Trademore youth."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Opportunities" },
        ]}
        actions={
          <Link
            href="/member/saved-opportunities"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Saved ({savedSet.size})
          </Link>
        }
      />

      {/* Filter Bar */}
      <form
        method="get"
        className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-4"
      >
        <Input
          name="q"
          defaultValue={searchQuery}
          placeholder="Search jobs, grants, orgs..."
          aria-label="Search opportunities"
          className="sm:col-span-2"
        />
        <Select
          name="category"
          defaultValue={categoryFilter}
          aria-label="Filter by category"
          options={[
            { value: "", label: "All Categories" },
            ...Object.entries(OPPORTUNITY_CATEGORY_LABELS).map(
              ([value, label]) => ({ value, label }),
            ),
          ]}
        />
        <Select
          name="work_mode"
          defaultValue={workModeFilter}
          aria-label="Filter by work mode"
          options={[
            { value: "", label: "All Work Modes" },
            { value: "onsite", label: "Onsite" },
            { value: "remote", label: "Remote" },
            { value: "hybrid", label: "Hybrid" },
          ]}
        />
        <div className="flex flex-col gap-2.5 sm:col-span-4 sm:flex-row sm:flex-wrap sm:items-center">
          <Button type="submit" size="sm" className="w-full sm:w-auto">
            Filter Opportunities
          </Button>
          {(categoryFilter || workModeFilter || searchQuery) && (
            <Link
              href="/member/opportunities"
              className={buttonStyles({
                variant: "ghost",
                size: "sm",
                className: "w-full sm:w-auto",
              })}
            >
              Reset
            </Link>
          )}
        </div>
      </form>

      {/* Active Opportunities */}
      {!opportunities || opportunities.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="size-6" />}
          title="No active opportunities found"
          description="Adjust your filters or check back soon for newly curated youth opportunities."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {opportunities.map((opp) => {
            const deadlineClosed = isDeadlinePassed(opp.deadline);
            return (
              <Card key={opp.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="forest">
                      {OPPORTUNITY_CATEGORY_LABELS[opp.category] ?? opp.category}
                    </Badge>
                    <Badge variant="neutral">{opp.work_mode}</Badge>
                    {deadlineClosed && <Badge variant="danger">Deadline Passed</Badge>}
                  </div>
                  <CardTitle className="pt-1">{opp.title}</CardTitle>
                  <CardDescription>{opp.organisation}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-ink/90 line-clamp-3 leading-relaxed">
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
                    {opp.source_name && (
                      <p>
                        Source:{" "}
                        <span className="font-medium text-ink">
                          {opp.source_name}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-start">
                    <SaveOpportunityButton
                      opportunityId={opp.id}
                      initialSaved={savedSet.has(opp.id)}
                      className="w-full sm:w-auto"
                    />
                    {opp.application_url && (
                      <a
                        href={opp.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonStyles({
                          variant: "primary",
                          size: "sm",
                          className: "w-full sm:w-auto",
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

      {/* Submit an Opportunity */}
      <Card id="submit-opportunity">
        <CardHeader>
          <CardTitle>Submit an Opportunity</CardTitle>
          <CardDescription>
            Share verified jobs, grants, scholarships, or training programmes. Submissions enter moderation review before publishing.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>

      {/* My Submitted Opportunities Moderation Tracker */}
      <Card>
        <CardHeader>
          <CardTitle>My Submitted Opportunities</CardTitle>
          <CardDescription>
            Track the moderation status of opportunities you have shared.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!mySubmissions || mySubmissions.length === 0 ? (
            <EmptyState
              title="No submitted opportunities yet"
              description="Opportunities you submit for community moderation will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {mySubmissions.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-border bg-canvas p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-display text-base font-semibold text-ink">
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
