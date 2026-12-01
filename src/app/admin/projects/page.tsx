import { CheckCircle2, Circle, FolderKanban } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { formatDate, formatDateTime, formatNgn } from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  addProjectMilestoneAction,
  addProjectUpdateAction,
  createProjectAction,
  toggleMilestoneCompleteAction,
  updateProjectProgressAction,
} from "./actions";

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "projects.manage")) {
    return (
      <AccessDeniedPanel
        requiredPermission="projects.manage"
        description="Managing community projects, milestones, and progress updates requires projects.manage."
      />
    );
  }

  if (!isFeatureEnabled(ctx.featureFlags, "projects")) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Community Projects & Initiatives"
          description="Track Trademore Estate youth projects, milestones, approved budgets, and public progress summaries."
          breadcrumbs={[
            { label: "Admin", href: "/admin/overview" },
            { label: "Projects" },
          ]}
        />
        <FeatureGateNotice
          title="Projects Tracker Module is Disabled"
          description="The projects feature flag is currently disabled. Enable it in Governance Settings when community projects are ready for tracking."
          phaseLabel="Phase 2 Module"
          statusLabel="Flag Disabled (projects = false)"
        />
      </div>
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [
    { data: projects, error },
    { data: milestones },
    { data: updates },
    { data: committees },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("project_milestones")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("project_updates")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("committees").select("id, name").order("name"),
  ]);

  const milestonesByProject = new Map<string, NonNullable<typeof milestones>>();
  for (const m of milestones ?? []) {
    const list = milestonesByProject.get(m.project_id) ?? [];
    list.push(m);
    milestonesByProject.set(m.project_id, list);
  }

  const updatesByProject = new Map<string, NonNullable<typeof updates>>();
  for (const u of updates ?? []) {
    const list = updatesByProject.get(u.project_id) ?? [];
    list.push(u);
    updatesByProject.set(u.project_id, list);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Community Projects & Initiatives"
        description="Coordinate community projects, track milestones, and publish transparent progress logs."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Projects" },
        ]}
        badges={<Badge variant="neutral">{projects?.length ?? 0} projects</Badge>}
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <Card>
        <CardHeader>
          <CardTitle>Create Project</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={createProjectAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField id="proj-title" label="Project Title" required>
              <Input
                name="title"
                required
                placeholder="e.g. Solar Streetlight Youth Audit"
              />
            </FormField>
            <FormField id="proj-comm" label="Lead Committee">
              <Select
                name="committee_id"
                options={[
                  { value: "", label: "Executive / No specific committee" },
                  ...(committees ?? []).map((c) => ({
                    value: c.id,
                    label: c.name,
                  })),
                ]}
              />
            </FormField>
            <FormField id="proj-start" label="Start Date">
              <Input name="start_date" type="date" />
            </FormField>
            <FormField id="proj-end" label="Target End Date">
              <Input name="end_date" type="date" />
            </FormField>
            <FormField id="proj-budget" label="Approved Budget (NGN)">
              <Input name="approved_budget_ngn" type="number" min={0} step="1" />
            </FormField>
            <FormField id="proj-status" label="Initial Status">
              <Select
                name="status"
                defaultValue="planned"
                options={[
                  { value: "planned", label: "Planned" },
                  { value: "active", label: "Active" },
                  { value: "on_hold", label: "On Hold" },
                  { value: "completed", label: "Completed" },
                ]}
              />
            </FormField>
            <FormField
              id="proj-obj"
              label="Objectives"
              className="sm:col-span-2"
            >
              <Textarea
                name="objectives"
                rows={2}
                placeholder="Key deliverables and community benefits..."
              />
            </FormField>
            <label className="inline-flex items-start gap-2 text-sm text-ink sm:col-span-2">
              <input
                type="checkbox"
                name="is_public_summary"
                defaultChecked
                className="mt-0.5 size-4 shrink-0 accent-forest"
              />
              <span>Publish summary publicly when Active or Completed</span>
            </label>
            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Creating project..."
                className="w-full sm:w-auto"
              >
                Create Project
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {!projects || projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="size-6" />}
          title="No projects tracked yet"
          description="Create your first community project above."
        />
      ) : (
        <div className="space-y-4">
          {projects.map((proj) => {
            const pMilestones = milestonesByProject.get(proj.id) ?? [];
            const pUpdates = updatesByProject.get(proj.id) ?? [];
            return (
              <Card key={proj.id}>
                <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="break-words">{proj.title}</CardTitle>
                      <StatusBadge status={proj.status} />
                      <Badge variant="forest">{proj.progress_percent}%</Badge>
                    </div>
                    <CardDescription>
                      {proj.approved_budget_ngn !== null
                        ? `Approved Budget: ${formatNgn(proj.approved_budget_ngn)} · `
                        : ""}
                      Start: {formatDate(proj.start_date, "TBD")} · End:{" "}
                      {formatDate(proj.end_date, "TBD")}
                    </CardDescription>
                  </div>

                  <form
                    action={updateProjectProgressAction}
                    className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto md:shrink-0"
                  >
                    <input type="hidden" name="project_id" value={proj.id} />
                    <Select
                      name="status"
                      defaultValue={proj.status}
                      aria-label={`Status for ${proj.title}`}
                      className="sm:!w-36"
                      options={[
                        { value: "planned", label: "Planned" },
                        { value: "active", label: "Active" },
                        { value: "on_hold", label: "On Hold" },
                        { value: "completed", label: "Completed" },
                        { value: "cancelled", label: "Cancelled" },
                      ]}
                    />
                    <Input
                      name="progress_percent"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={proj.progress_percent}
                      aria-label="Progress percentage"
                      className="sm:!w-24"
                    />
                    <ActionSubmitButton
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto sm:shrink-0"
                    >
                      Update
                    </ActionSubmitButton>
                  </form>
                </CardHeader>

                <CardContent className="space-y-5">
                  {proj.objectives && (
                    <p className="text-sm text-ink">{proj.objectives}</p>
                  )}

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* Milestones */}
                    <div className="rounded-xl border border-border bg-canvas p-4 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Milestones ({pMilestones.length})
                      </p>
                      {pMilestones.map((m) => (
                        <form
                          key={m.id}
                          action={toggleMilestoneCompleteAction}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2"
                        >
                          <input type="hidden" name="milestone_id" value={m.id} />
                          <input
                            type="hidden"
                            name="next_completed"
                            value={m.is_completed ? "false" : "true"}
                          />
                          <div className="flex items-center gap-2 min-w-0">
                            {m.is_completed ? (
                              <CheckCircle2
                                className="size-4 shrink-0 text-forest"
                                aria-hidden="true"
                              />
                            ) : (
                              <Circle
                                className="size-4 shrink-0 text-muted"
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={
                                m.is_completed
                                  ? "text-sm line-through text-muted"
                                  : "text-sm font-medium text-ink"
                              }
                            >
                              {m.title}
                            </span>
                          </div>
                          <ActionSubmitButton
                            variant="ghost"
                            size="sm"
                            className="shrink-0"
                          >
                            {m.is_completed ? "Reopen" : "Done"}
                          </ActionSubmitButton>
                        </form>
                      ))}

                      <form
                        action={addProjectMilestoneAction}
                        className="flex flex-col gap-2 border-t border-border pt-2 sm:flex-row"
                      >
                        <input type="hidden" name="project_id" value={proj.id} />
                        <Input
                          name="title"
                          required
                          placeholder="New milestone title..."
                          className="flex-1"
                        />
                        <Input
                          name="due_date"
                          type="date"
                          aria-label="Milestone due date"
                          className="sm:w-40"
                        />
                        <ActionSubmitButton
                          variant="secondary"
                          size="sm"
                          className="w-full sm:w-auto sm:shrink-0"
                        >
                          Add
                        </ActionSubmitButton>
                      </form>
                    </div>

                    {/* Progress Updates */}
                    <div className="space-y-3 rounded-xl border border-border bg-canvas p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Progress Updates ({pUpdates.length})
                      </p>
                      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {pUpdates.map((u) => (
                          <div
                            key={u.id}
                            className="rounded-lg border border-border bg-surface p-2.5 text-sm"
                          >
                            <p className="text-xs text-muted">
                              {formatDateTime(u.created_at)}
                            </p>
                            <p className="mt-0.5 break-words text-ink">
                              {u.summary}
                            </p>
                          </div>
                        ))}
                      </div>
                      <form
                        action={addProjectUpdateAction}
                        className="flex flex-col gap-2 pt-2 border-t border-border sm:flex-row"
                      >
                        <input type="hidden" name="project_id" value={proj.id} />
                        <Input
                          name="summary"
                          required
                          placeholder="Post brief progress update..."
                        />
                        <ActionSubmitButton
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto sm:shrink-0"
                        >
                          Post
                        </ActionSubmitButton>
                      </form>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
