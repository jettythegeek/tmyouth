import Link from "next/link";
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
  deleteCommitteeAction,
  updateCommitteeAction,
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
  const [{ data: committees, error }, { data: requests }, { data: members }] =
    await Promise.all([
      supabase.from("committees").select("*").order("name"),
      supabase
        .from("committee_members")
        .select("*")
        .order("requested_at", { ascending: false }),
      supabase
        .from("member_profiles")
        .select("id, full_name, membership_number")
        .eq("membership_status", "verified")
        .order("full_name")
        .limit(300),
    ]);

  const memberOptions = [
    { value: "", label: "Unassigned" },
    ...(members ?? []).map((m) => ({
      value: m.id,
      label: `${m.full_name || "Member"}${m.membership_number ? ` (${m.membership_number})` : ""}`,
    })),
  ];

  const userIds = Array.from(
    new Set([
      ...(requests ?? []).map((r) => r.user_id),
      ...(committees ?? [])
        .map((c) => c.head_user_id)
        .filter((id): id is string => Boolean(id)),
    ]),
  );
  const { data: profiles } =
    userIds.length > 0
      ? await supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .in("id", userIds)
      : { data: [] };

  const committeeMap = new Map((committees ?? []).map((c) => [c.id, c.name]));
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const approvedCountByCommittee = new Map<string, number>();
  for (const r of requests ?? []) {
    if (r.status === "approved") {
      approvedCountByCommittee.set(
        r.committee_id,
        (approvedCountByCommittee.get(r.committee_id) ?? 0) + 1,
      );
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Committees & Working Groups"
        description="Establish TPYA committees, assign chairpersons, manage active teams, and review member participation requests."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Committees" },
        ]}
        badges={
          <>
            <Badge variant="neutral" className="bg-white/10 text-white">
              {committees?.length ?? 0} committees
            </Badge>
            <Badge variant="gold" className="bg-[#FEB835]/20 text-white">
              {(requests ?? []).filter((r) => r.status === "pending").length}{" "}
              pending requests
            </Badge>
          </>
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
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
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
            <FormField id="comm-head" label="Chairperson / Head (Optional)">
              <Select name="head_user_id" options={memberOptions} />
            </FormField>
            <FormField
              id="comm-mandate"
              label="Mandate"
              className="sm:col-span-3"
            >
              <Textarea
                name="mandate"
                rows={2}
                placeholder="Committee responsibilities and scope..."
              />
            </FormField>
            <div className="sm:col-span-3">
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

      {/* Standing Committees Directory */}
      <Card>
        <CardHeader>
          <CardTitle>Standing Committees ({committees?.length ?? 0})</CardTitle>
          <CardDescription>
            Edit committee details, update status, or assign committee
            chairpersons.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!committees || committees.length === 0 ? (
            <EmptyState
              icon={<Building2 className="size-6" />}
              title="No committees created yet"
              description="Create your first standing committee above."
            />
          ) : (
            <div className="space-y-4">
              {committees.map((comm) => {
                const head = comm.head_user_id
                  ? profileMap.get(comm.head_user_id)
                  : null;
                const memberCount = approvedCountByCommittee.get(comm.id) ?? 0;
                return (
                  <div
                    key={comm.id}
                    className="space-y-3 rounded-2xl border border-border bg-canvas p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-ink">
                            {comm.name}
                          </h3>
                          <StatusBadge status={comm.status} />
                          <Badge variant="forest">
                            {memberCount} approved{" "}
                            {memberCount === 1 ? "member" : "members"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted">
                          Chair:{" "}
                          {head ? (
                            <Link
                              href={`/admin/members/${head.id}`}
                              className="font-semibold text-forest hover:underline"
                            >
                              {head.full_name}
                            </Link>
                          ) : (
                            "Unassigned"
                          )}
                        </p>
                        {comm.mandate && (
                          <p className="text-sm text-ink/90">{comm.mandate}</p>
                        )}
                      </div>

                      <form action={deleteCommitteeAction}>
                        <input type="hidden" name="id" value={comm.id} />
                        <ActionSubmitButton
                          variant="danger"
                          size="sm"
                          confirmMessage={`Delete committee "${comm.name}" and its membership records?`}
                        >
                          Delete
                        </ActionSubmitButton>
                      </form>
                    </div>

                    <details className="rounded-xl border border-border bg-white p-3">
                      <summary className="cursor-pointer text-xs font-semibold text-[#1C4425]">
                        Edit Committee Settings
                      </summary>
                      <form
                        action={updateCommitteeAction}
                        className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3"
                      >
                        <input type="hidden" name="id" value={comm.id} />
                        <FormField
                          id={`edit-comm-name-${comm.id}`}
                          label="Name"
                          required
                        >
                          <Input name="name" defaultValue={comm.name} required />
                        </FormField>
                        <FormField
                          id={`edit-comm-status-${comm.id}`}
                          label="Status"
                        >
                          <Select
                            name="status"
                            defaultValue={comm.status}
                            options={[
                              { value: "active", label: "Active" },
                              { value: "inactive", label: "Inactive" },
                              { value: "archived", label: "Archived" },
                            ]}
                          />
                        </FormField>
                        <FormField
                          id={`edit-comm-head-${comm.id}`}
                          label="Chairperson"
                        >
                          <Select
                            name="head_user_id"
                            defaultValue={comm.head_user_id ?? ""}
                            options={memberOptions}
                          />
                        </FormField>
                        <FormField
                          id={`edit-comm-mandate-${comm.id}`}
                          label="Mandate"
                          className="sm:col-span-3"
                        >
                          <Textarea
                            name="mandate"
                            rows={2}
                            defaultValue={comm.mandate ?? ""}
                          />
                        </FormField>
                        <div className="sm:col-span-3">
                          <ActionSubmitButton
                            variant="secondary"
                            size="sm"
                            pendingLabel="Saving..."
                          >
                            Save Committee
                          </ActionSubmitButton>
                        </div>
                      </form>
                    </details>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Committee Membership Requests &amp; Roster</CardTitle>
          <CardDescription>
            Approve, reject, or remove members from standing committees.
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
                        <Link
                          href={`/admin/members/${row.user_id}`}
                          className="hover:text-forest hover:underline"
                        >
                          {p?.full_name || row.user_id.slice(0, 8)}
                        </Link>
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
                      <form
                        action={decideCommitteeMemberAction}
                        className="w-full sm:w-auto"
                      >
                        <input
                          type="hidden"
                          name="membership_id"
                          value={row.id}
                        />
                        <input
                          type="hidden"
                          name="next_status"
                          value="approved"
                        />
                        <ActionSubmitButton
                          variant="primary"
                          size="sm"
                          className="w-full sm:w-auto"
                        >
                          Approve
                        </ActionSubmitButton>
                      </form>
                    )}
                    {row.status === "pending" && (
                      <form
                        action={decideCommitteeMemberAction}
                        className="w-full sm:w-auto"
                      >
                        <input
                          type="hidden"
                          name="membership_id"
                          value={row.id}
                        />
                        <input
                          type="hidden"
                          name="next_status"
                          value="rejected"
                        />
                        <ActionSubmitButton
                          variant="danger"
                          size="sm"
                          className="w-full sm:w-auto"
                        >
                          Reject
                        </ActionSubmitButton>
                      </form>
                    )}
                    {row.status === "approved" && (
                      <form
                        action={decideCommitteeMemberAction}
                        className="w-full sm:w-auto"
                      >
                        <input
                          type="hidden"
                          name="membership_id"
                          value={row.id}
                        />
                        <input
                          type="hidden"
                          name="next_status"
                          value="removed"
                        />
                        <ActionSubmitButton
                          variant="outline"
                          size="sm"
                          confirmMessage="Remove this member from the committee?"
                          className="w-full sm:w-auto"
                        >
                          Remove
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
