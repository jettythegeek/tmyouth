import Link from "next/link";
import { Briefcase, Star } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  formatDate,
  formatDateTime,
  isDeadlinePassed,
} from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  createOfficialOpportunityAction,
  moderateOpportunityAction,
  toggleFeatureOpportunityAction,
} from "./actions";

const STATUS_TABS = [
  { key: "pending_review", label: "Pending Review" },
  { key: "published", label: "Published" },
  { key: "rejected", label: "Rejected" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
] as const;

export default async function AdminOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "opportunities.moderate")) {
    return (
      <AccessDeniedPanel
        requiredPermission="opportunities.moderate"
        description="Moderating youth opportunity submissions and creating official opportunities requires opportunities.moderate."
      />
    );
  }

  const activeStatus = getSearchParamValue(sp.status, "pending_review");
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  let query = supabase
    .from("opportunities")
    .select("*")
    .order("created_at", { ascending: false });

  if (activeStatus !== "all") {
    query = query.eq("status", activeStatus);
  }

  const { data: opportunities, error } = await query;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Opportunities Moderation"
        description="Review member-submitted jobs, scholarships, grants, and trainings, publish official listings, and close expired posts."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Opportunities" },
        ]}
        badges={
          <Badge variant="neutral">
            {opportunities?.length ?? 0} opportunities
          </Badge>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <Card>
        <CardHeader>
          <CardTitle>Publish Official Opportunity</CardTitle>
          <CardDescription>
            Create and immediately publish a vetted opportunity on behalf of TPYA.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={createOfficialOpportunityAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField id="opp-title" label="Opportunity Title" required>
              <Input name="title" required placeholder="e.g. Umuahia Tech Fellowship" />
            </FormField>
            <FormField id="opp-org" label="Organisation" required>
              <Input name="organisation" required placeholder="e.g. Abia Youth Hub" />
            </FormField>
            <FormField id="opp-cat" label="Category" required>
              <Select
                name="category"
                defaultValue="jobs_internships"
                options={Object.entries(OPPORTUNITY_CATEGORY_LABELS).map(
                  ([value, label]) => ({ value, label }),
                )}
              />
            </FormField>
            <FormField id="opp-mode" label="Work Mode">
              <Select
                name="work_mode"
                defaultValue="onsite"
                options={[
                  { value: "onsite", label: "Onsite" },
                  { value: "remote", label: "Remote" },
                  { value: "hybrid", label: "Hybrid" },
                ]}
              />
            </FormField>
            <FormField id="opp-location" label="Location">
              <Input name="location" placeholder="e.g. Umuahia, Abia State" />
            </FormField>
            <FormField id="opp-deadline" label="Application Deadline">
              <Input name="deadline" type="date" />
            </FormField>
            <FormField id="opp-url" label="Application URL">
              <Input
                name="application_url"
                type="url"
                placeholder="https://example.org/apply"
              />
            </FormField>
            <FormField id="opp-source" label="Source Name" required>
              <Input
                name="source_name"
                required
                placeholder="e.g. TPYA Careers Desk"
              />
            </FormField>
            <FormField
              id="opp-elig"
              label="Eligibility"
              className="sm:col-span-2"
            >
              <Input
                name="eligibility"
                placeholder="Age, residency, or academic criteria..."
              />
            </FormField>
            <FormField
              id="opp-desc"
              label="Description"
              required
              className="sm:col-span-2"
            >
              <Textarea
                name="description"
                rows={3}
                required
                placeholder="Full opportunity details (min 20 characters)..."
              />
            </FormField>
            <div className="flex flex-wrap gap-x-6 gap-y-2.5 sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  name="is_featured"
                  className="size-4 shrink-0 accent-forest"
                />
                <span>Feature at top of board</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Publishing..."
                className="w-full sm:w-auto"
              >
                Publish Official Opportunity
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <nav
        aria-label="Opportunity status filter"
        className="flex-wrap-balance flex gap-2"
      >
        {STATUS_TABS.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin/opportunities?status=${tab.key}`}
            className={buttonStyles({
              variant: activeStatus === tab.key ? "primary" : "outline",
              size: "sm",
            })}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {!opportunities || opportunities.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="size-6" />}
          title="No opportunities in this queue"
          description="No opportunity listings match the selected status filter."
        />
      ) : (
        <div className="space-y-4">
          {opportunities.map((opp) => {
            const isExpired = isDeadlinePassed(opp.deadline);
            return (
              <Card key={opp.id}>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="break-words">{opp.title}</CardTitle>
                      <StatusBadge status={opp.status} />
                      {opp.is_featured && (
                        <Badge variant="gold">
                          <Star className="size-3" aria-hidden="true" />
                          <span>Featured</span>
                        </Badge>
                      )}
                      {isExpired && <Badge variant="warning">Deadline Passed</Badge>}
                    </div>
                    <CardDescription>
                      {opp.organisation} ·{" "}
                      {OPPORTUNITY_CATEGORY_LABELS[opp.category] ?? opp.category} ·{" "}
                      {opp.work_mode}
                      {opp.location ? ` · ${opp.location}` : ""} · Deadline:{" "}
                      {formatDate(opp.deadline, "Rolling / Unspecified")}
                    </CardDescription>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <form action={toggleFeatureOpportunityAction}>
                      <input type="hidden" name="id" value={opp.id} />
                      <input
                        type="hidden"
                        name="next_featured"
                        value={opp.is_featured ? "false" : "true"}
                      />
                      <ActionSubmitButton variant="outline" size="sm">
                        {opp.is_featured ? "Unfeature" : "Feature"}
                      </ActionSubmitButton>
                    </form>

                    {opp.status !== "published" && (
                      <form action={moderateOpportunityAction}>
                        <input type="hidden" name="id" value={opp.id} />
                        <input type="hidden" name="next_status" value="published" />
                        <ActionSubmitButton variant="primary" size="sm">
                          Publish
                        </ActionSubmitButton>
                      </form>
                    )}

                    {opp.status === "published" && (
                      <form action={moderateOpportunityAction}>
                        <input type="hidden" name="id" value={opp.id} />
                        <input type="hidden" name="next_status" value="closed" />
                        <ActionSubmitButton variant="secondary" size="sm">
                          Close Listing
                        </ActionSubmitButton>
                      </form>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="text-sm text-ink break-words whitespace-pre-line">
                    {opp.description}
                  </p>
                  <p className="text-xs text-muted">
                    Source: {opp.source_name || "Unspecified"} · Submitted{" "}
                    {formatDateTime(opp.created_at)}
                  </p>

                  {opp.rejection_reason && (
                    <div className="rounded-xl border border-[#f5b8b8] bg-[#fef2f2] p-3 text-sm text-[#991b1b]">
                      <strong>Rejection Reason:</strong> {opp.rejection_reason}
                    </div>
                  )}

                  {opp.status === "pending_review" && (
                    <form
                      action={moderateOpportunityAction}
                      className="flex flex-col gap-3 rounded-xl border border-[#f5b8b8] bg-[#fff5f5] p-3.5 sm:flex-row sm:items-end"
                    >
                      <input type="hidden" name="id" value={opp.id} />
                      <input type="hidden" name="next_status" value="rejected" />
                      <FormField
                        id={`rej-opp-${opp.id}`}
                        label="Reject with Reason"
                        className="flex-1"
                        required
                      >
                        <Input
                          name="rejection_reason"
                          required
                          placeholder="Reason for rejecting this submission..."
                        />
                      </FormField>
                      <ActionSubmitButton
                        variant="danger"
                        size="sm"
                        className="w-full shrink-0 sm:w-auto"
                      >
                        Reject
                      </ActionSubmitButton>
                    </form>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
