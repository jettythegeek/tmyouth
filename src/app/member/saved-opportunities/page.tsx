import Link from "next/link";
import { Award, ExternalLink, MapPin } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  formatDate,
  isDeadlinePassed,
} from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { RevealGroup } from "@/components/animate-ui";
import { SaveOpportunityButton } from "@/components/member/SaveOpportunityButton";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  buttonStyles,
} from "@/components/ui";

export default async function MemberSavedOpportunitiesPage() {
  const ctx = await requireAuth("/member/saved-opportunities");
  const supabase = await createClient();

  const { data: savedRows } = await supabase
    .from("saved_opportunities")
    .select(
      "created_at, opportunity_id, opportunities (id, title, organisation, category, description, location, work_mode, deadline, application_url, source_name, status)",
    )
    .eq("user_id", ctx.user.id)
    .order("created_at", { ascending: false });

  const items = (savedRows ?? []).filter((row) => row.opportunities !== null);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Saved Opportunities"
        description="Opportunities you bookmarked for quick follow-up and application."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Saved Opportunities" },
        ]}
        actions={
          <Link
            href="/member/opportunities"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Browse Opportunities
          </Link>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<Award className="size-6" />}
          title="No saved opportunities yet"
          description="Bookmark jobs, scholarships, or grants from the Opportunities Hub to keep track of deadlines here."
          action={
            <Link
              href="/member/opportunities"
              className={buttonStyles({ variant: "primary" })}
            >
              Explore Opportunities
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <RevealGroup holdDelay={50}>
            {items.map((row) => {
              const opp = row.opportunities!;
              const deadlineClosed = isDeadlinePassed(opp.deadline);
              return (
                <Card key={opp.id} interactive className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="forest">
                      {OPPORTUNITY_CATEGORY_LABELS[opp.category] ?? opp.category}
                    </Badge>
                    <Badge variant="neutral">{opp.work_mode}</Badge>
                    {deadlineClosed && <Badge variant="danger">Deadline Passed</Badge>}
                  </div>
                  <CardTitle className="break-words pt-1">{opp.title}</CardTitle>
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
                    <p>Saved on {formatDate(row.created_at)}</p>
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-start">
                    <SaveOpportunityButton
                      opportunityId={opp.id}
                      initialSaved={true}
                      labelWhenSaved="Unsave"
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
                        <span>Apply Externally</span>
                        <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          </RevealGroup>
        </div>
      )}
    </div>
  );
}
