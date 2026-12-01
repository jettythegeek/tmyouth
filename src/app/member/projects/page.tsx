import Link from "next/link";
import { CheckCircle2, Clock, FolderKanban } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { formatDate, formatDateTime, formatNgn } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { AnimatedProgressBar, RevealGroup } from "@/components/animate-ui";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";

export default async function MemberProjectsPage() {
  const ctx = await requireAuth("/member/projects");

  if (!isFeatureEnabled(ctx.featureFlags, "projects")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Community Projects"
          description="Track TPYA youth development projects, milestones, and progress updates."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Projects" },
          ]}
        />
        <FeatureGateNotice
          title="Community Projects Module Is Currently Paused"
          description="TPYA leadership has temporarily paused the Community Projects module in Governance Settings."
          phaseLabel="Governance Module"
          statusLabel="Paused by Admin"
          action={
            <Link
              href="/member/dashboard"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Return to Dashboard
            </Link>
          }
        />
      </div>
    );
  }

  if (!ctx.isVerifiedMember && !ctx.permissions.includes("projects.manage")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Community Projects"
          description="Track TPYA estate initiatives, milestones, and transparent progress updates."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Projects" },
          ]}
        />
        <EmptyState
          icon={<FolderKanban className="size-6" />}
          title="Active Membership Required"
          description="Complete your TPYA registration to view community project timelines and milestones."
          action={
            <Link
              href="/member/membership"
              className={buttonStyles({ variant: "primary" })}
            >
              Open Membership &amp; Card
            </Link>
          }
        />
      </div>
    );
  }

  const supabase = await createClient();
  const [{ data: projects }, { data: milestones }, { data: updates }, { data: committees }] =
    await Promise.all([
      supabase
        .from("projects")
        .select("*")
        .neq("status", "cancelled")
        .order("updated_at", { ascending: false }),
      supabase
        .from("project_milestones")
        .select("*")
        .order("due_date", { ascending: true, nullsFirst: false }),
      supabase
        .from("project_updates")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("committees").select("id, name"),
    ]);

  type MilestoneRow = Database["public"]["Tables"]["project_milestones"]["Row"];
  type UpdateRow = Database["public"]["Tables"]["project_updates"]["Row"];

  const milestonesByProject = new Map<string, MilestoneRow[]>();
  for (const m of milestones ?? []) {
    const list = milestonesByProject.get(m.project_id) ?? [];
    list.push(m);
    milestonesByProject.set(m.project_id, list);
  }

  const updatesByProject = new Map<string, UpdateRow[]>();
  for (const u of updates ?? []) {
    const list = updatesByProject.get(u.project_id) ?? [];
    list.push(u);
    updatesByProject.set(u.project_id, list);
  }

  const committeeMap = new Map((committees ?? []).map((c) => [c.id, c.name]));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Community Projects"
        description="Follow live Trademore Estate youth initiatives, milestone completion, and official progress updates."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Projects" },
        ]}
      />

      {!projects || projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="size-6" />}
          title="No community projects listed yet"
          description="Community projects published by TPYA leadership and committees will appear here."
        />
      ) : (
        <div className="space-y-5">
          <RevealGroup holdDelay={50}>
            {projects.map((proj) => {
              const projMilestones = milestonesByProject.get(proj.id) ?? [];
              const projUpdates = updatesByProject.get(proj.id) ?? [];
              const completedMilestones = projMilestones.filter(
                (m) => m.is_completed,
              ).length;
              const committeeName = proj.committee_id
                ? committeeMap.get(proj.committee_id)
                : null;

              return (
                <Card key={proj.id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={proj.status} />
                        {committeeName && (
                          <Badge variant="neutral">{committeeName}</Badge>
                        )}
                        <Badge variant="forest">
                          {proj.progress_percent}% Complete
                        </Badge>
                      </div>
                      {proj.approved_budget_ngn !== null && (
                        <Badge variant="gold">
                          Approved Budget: {formatNgn(proj.approved_budget_ngn)}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="pt-1 text-xl text-[#1C4425]">
                      {proj.title}
                    </CardTitle>
                    <CardDescription>
                      {proj.start_date
                        ? `Start: ${formatDate(proj.start_date)}`
                        : "Start date TBA"}
                      {proj.end_date
                        ? ` · Target Completion: ${formatDate(proj.end_date)}`
                        : ""}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-muted">
                        <span>Overall Progress</span>
                        <span>{proj.progress_percent}%</span>
                      </div>
                      <AnimatedProgressBar
                        percentage={proj.progress_percent}
                        ariaLabel={`${proj.title} progress ${proj.progress_percent}%`}
                        className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5F0D5]"
                        barClassName="h-full w-full origin-left rounded-full bg-[#1C4425]"
                      />
                    </div>

                    {proj.objectives && (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                        {proj.objectives}
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {/* Milestones */}
                      <div className="space-y-2.5 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/60 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1C4425]">
                          Milestones ({completedMilestones}/
                          {projMilestones.length})
                        </p>
                        {projMilestones.length === 0 ? (
                          <p className="text-xs text-muted">
                            No milestones added yet.
                          </p>
                        ) : (
                          <ul className="space-y-2">
                            {projMilestones.map((m) => (
                              <li
                                key={m.id}
                                className="flex items-start gap-2 rounded-xl border border-[#DCE7D8] bg-white px-3 py-2 text-sm"
                              >
                                {m.is_completed ? (
                                  <CheckCircle2
                                    className="mt-0.5 size-4 shrink-0 text-[#14532d]"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Clock
                                    className="mt-0.5 size-4 shrink-0 text-muted"
                                    aria-hidden="true"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={
                                      m.is_completed
                                        ? "font-medium text-muted line-through"
                                        : "font-medium text-ink"
                                    }
                                  >
                                    {m.title}
                                  </p>
                                  {m.due_date && (
                                    <p className="text-xs text-muted">
                                      Target: {formatDate(m.due_date)}
                                    </p>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Progress Updates */}
                      <div className="space-y-2.5 rounded-2xl border border-border bg-canvas p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted">
                          Progress Updates ({projUpdates.length})
                        </p>
                        {projUpdates.length === 0 ? (
                          <p className="text-xs text-muted">
                            No progress updates posted yet.
                          </p>
                        ) : (
                          <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                            {projUpdates.map((u) => (
                              <li
                                key={u.id}
                                className="rounded-xl border border-border bg-white p-3 text-sm"
                              >
                                <p className="text-xs font-medium text-muted">
                                  {formatDateTime(u.created_at)}
                                </p>
                                <p className="mt-1 whitespace-pre-line text-ink">
                                  {u.summary}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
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
