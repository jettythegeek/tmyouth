import { Vote } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { formatDateTime } from "@/lib/format";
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
  ToastBanner,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { createPollAction, transitionPollStatusAction } from "./actions";

export default async function AdminPollsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "polls.manage")) {
    return (
      <AccessDeniedPanel
        requiredPermission="polls.manage"
        description="Creating and managing consultative community polls requires polls.manage."
      />
    );
  }

  if (!isFeatureEnabled(ctx.featureFlags, "polls")) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Consultative Community Polls"
          description="Non-binding community feedback polls (binding executive elections are strictly disallowed)."
          breadcrumbs={[
            { label: "Admin", href: "/admin/overview" },
            { label: "Polls" },
          ]}
        />
        <FeatureGateNotice
          title="Community Polls Module is Disabled"
          description="The polls feature flag is currently disabled. Enable it in Governance Settings when consultative polls are approved."
          phaseLabel="Phase 3 Module"
          statusLabel="Flag Disabled (polls = false)"
        />
      </div>
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [{ data: polls, error }, { data: options }, { data: votes }] =
    await Promise.all([
      supabase
        .from("polls")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("poll_options")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase.from("poll_votes").select("poll_id, option_id"),
    ]);

  const optionsByPoll = new Map<string, NonNullable<typeof options>>();
  for (const o of options ?? []) {
    const list = optionsByPoll.get(o.poll_id) ?? [];
    list.push(o);
    optionsByPoll.set(o.poll_id, list);
  }

  const voteCounts = new Map<string, number>();
  for (const v of votes ?? []) {
    voteCounts.set(v.option_id, (voteCounts.get(v.option_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Consultative Community Polls"
        description="Gather non-binding resident youth preferences on schedules, events, and community priorities."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Polls" },
        ]}
        badges={<Badge variant="neutral">{polls?.length ?? 0} polls</Badge>}
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <ToastBanner
        variant="warning"
        title="Consultative Only — Binding Elections Disallowed"
        message="This module is strictly for non-binding consultative community polls. Formal association elections and constitutional votes must never be conducted via this poll builder."
      />

      <Card>
        <CardHeader>
          <CardTitle>Create Consultative Poll</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={createPollAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField
              id="poll-title"
              label="Poll Question / Title"
              required
              className="sm:col-span-2"
            >
              <Input
                name="title"
                required
                placeholder="e.g. Preferred Day for Monthly Estate Sanitation"
              />
            </FormField>
            <FormField id="poll-scope" label="Eligible Voters">
              <Select
                name="eligible_scope"
                defaultValue="verified_members"
                options={[
                  { value: "verified_members", label: "Verified Members Only" },
                  { value: "all_authenticated", label: "All Signed-In Users" },
                ]}
              />
            </FormField>
            <FormField id="poll-closes" label="Closing Date/Time (Optional)">
              <Input name="closes_at" type="datetime-local" />
            </FormField>
            <FormField
              id="poll-desc"
              label="Context / Description"
              className="sm:col-span-2"
            >
              <Input
                name="description"
                placeholder="Explain how this consultative feedback will be used..."
              />
            </FormField>
            <FormField
              id="poll-options"
              label="Poll Options (One per line)"
              required
              className="sm:col-span-2"
            >
              <Textarea
                name="options_raw"
                rows={3}
                required
                placeholder={"First Saturday (7am–10am)\nLast Saturday (7am–10am)"}
              />
            </FormField>
            <label className="inline-flex items-center gap-2 text-sm text-ink sm:col-span-2">
              <input
                type="checkbox"
                name="open_immediately"
                className="size-4 shrink-0 accent-forest"
              />
              <span>Open poll immediately</span>
            </label>
            <div className="sm:col-span-2">
              <ActionSubmitButton pendingLabel="Creating poll..." className="w-full sm:w-auto">
                Create Poll
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {!polls || polls.length === 0 ? (
        <EmptyState
          icon={<Vote className="size-6" />}
          title="No polls created yet"
          description="Create your first consultative poll above."
        />
      ) : (
        <div className="space-y-4">
          {polls.map((poll) => {
            const opts = optionsByPoll.get(poll.id) ?? [];
            const totalVotes = opts.reduce(
              (sum, o) => sum + (voteCounts.get(o.id) ?? 0),
              0,
            );
            return (
              <Card key={poll.id}>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="break-words">{poll.title}</CardTitle>
                      <StatusBadge status={poll.status} />
                      <Badge variant="neutral">{totalVotes} votes</Badge>
                    </div>
                    <CardDescription>
                      Scope: {poll.eligible_scope.replaceAll("_", " ")} · Created{" "}
                      {formatDateTime(poll.created_at)}
                    </CardDescription>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {poll.status === "draft" && (
                      <form action={transitionPollStatusAction}>
                        <input type="hidden" name="poll_id" value={poll.id} />
                        <input type="hidden" name="next_status" value="open" />
                        <ActionSubmitButton variant="primary" size="sm">
                          Open Poll
                        </ActionSubmitButton>
                      </form>
                    )}
                    {poll.status === "open" && (
                      <form action={transitionPollStatusAction}>
                        <input type="hidden" name="poll_id" value={poll.id} />
                        <input type="hidden" name="next_status" value="closed" />
                        <ActionSubmitButton variant="secondary" size="sm">
                          Close Poll
                        </ActionSubmitButton>
                      </form>
                    )}
                    {poll.status !== "archived" && (
                      <form action={transitionPollStatusAction}>
                        <input type="hidden" name="poll_id" value={poll.id} />
                        <input type="hidden" name="next_status" value="archived" />
                        <ActionSubmitButton variant="outline" size="sm">
                          Archive
                        </ActionSubmitButton>
                      </form>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-2">
                  {poll.description && (
                    <p className="text-sm text-muted break-words">{poll.description}</p>
                  )}
                  <ul className="space-y-2">
                    {opts.map((opt) => {
                      const count = voteCounts.get(opt.id) ?? 0;
                      const pct =
                        totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                      return (
                        <li
                          key={opt.id}
                          className="rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="min-w-0 break-words font-medium text-ink">
                              {opt.label}
                            </span>
                            <span className="shrink-0 whitespace-nowrap text-xs font-semibold tabular-nums text-muted">
                              {count} ({pct}%)
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
