import { Building2 } from "@/components/icons";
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
  ResponsiveTable,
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
  createCommitteeAction,
  decideCommitteeMemberAction,
} from "./actions";

export default async function AdminCommitteesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "committees.manage")) {
    return (
      <AccessDeniedPanel
        requiredPermission="committees.manage"
        description="Managing standing committees and approving member join requests requires committees.manage."
      />
    );
  }

  if (!isFeatureEnabled(ctx.featureFlags, "committees")) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Committees & Working Groups"
          description="Create standing committees and approve or reject member committee join requests."
          breadcrumbs={[
            { label: "Admin", href: "/admin/overview" },
            { label: "Committees" },
          ]}
        />
        <FeatureGateNotice
          title="Committees Module is Disabled"
          description="The committees feature flag is currently disabled. Enable it in Governance Settings when standing committees are ready to onboard members."
          phaseLabel="Phase 2 Module"
          statusLabel="Flag Disabled (committees = false)"
        />
      </div>
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [{ data: committees, error }, { data: requests }] = await Promise.all([
    supabase.from("committees").select("*").order("name"),
    supabase
      .from("committee_members")
      .select("*")
      .order("requested_at", { ascending: false }),
  ]);

  const userIds = Array.from(new Set((requests ?? []).map((r) => r.user_id)));
  const { data: profiles } =
    userIds.length > 0
      ? await supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .in("id", userIds)
      : { data: [] };

  const committeeMap = new Map((committees ?? []).map((c) => [c.id, c.name]));
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Committees & Working Groups"
        description="Establish TPYA committees and review member participation requests."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Committees" },
        ]}
        badges={
          <Badge variant="neutral">{committees?.length ?? 0} committees</Badge>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <Card>
        <CardHeader>
          <CardTitle>Create Committee</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={createCommitteeAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField id="comm-name" label="Committee Name" required>
              <Input
                name="name"
                required
                placeholder="e.g. Youth Empowerment & Tech"
              />
            </FormField>
            <FormField id="comm-status" label="Status">
              <Select
                name="status"
                defaultValue="active"
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                  { value: "archived", label: "Archived" },
                ]}
              />
            </FormField>
            <FormField
              id="comm-mandate"
              label="Mandate"
              className="sm:col-span-2"
            >
              <Textarea
                name="mandate"
                rows={2}
                placeholder="Committee responsibilities and scope..."
              />
            </FormField>
            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Creating..."
                className="w-full sm:w-auto"
              >
                Create Committee
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Committee Membership Requests</CardTitle>
          <CardDescription>
            Approve or reject member requests to join standing committees.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Committee join requests"
            srOnlyCaption
            data={requests ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                icon={<Building2 className="size-6" />}
                title="No committee requests yet"
                description="Member requests to join committees will appear here."
              />
            }
            columns={[
              {
                key: "member",
                header: "Member",
                render: (row) => {
                  const p = profileMap.get(row.user_id);
                  return (
                    <div>
                      <p className="font-semibold text-ink">
                        {p?.full_name || row.user_id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-muted">
                        {p?.membership_number ?? "Verified Member"}
                      </p>
                    </div>
                  );
                },
              },
              {
                key: "committee",
                header: "Committee",
                render: (row) => (
                  <div>
                    <p className="font-medium text-ink">
                      {committeeMap.get(row.committee_id) ?? "Committee"}
                    </p>
                    <p className="text-xs text-muted">
                      Requested {formatDateTime(row.requested_at)}
                    </p>
                  </div>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
              {
                key: "actions",
                header: "Decision",
                render: (row) => (
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {row.status !== "approved" && (
                      <form action={decideCommitteeMemberAction} className="w-full sm:w-auto">
                        <input type="hidden" name="membership_id" value={row.id} />
                        <input type="hidden" name="next_status" value="approved" />
                        <ActionSubmitButton variant="primary" size="sm" className="w-full sm:w-auto">
                          Approve
                        </ActionSubmitButton>
                      </form>
                    )}
                    {row.status === "pending" && (
                      <form action={decideCommitteeMemberAction} className="w-full sm:w-auto">
                        <input type="hidden" name="membership_id" value={row.id} />
                        <input type="hidden" name="next_status" value="rejected" />
                        <ActionSubmitButton variant="danger" size="sm" className="w-full sm:w-auto">
                          Reject
                        </ActionSubmitButton>
                      </form>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
