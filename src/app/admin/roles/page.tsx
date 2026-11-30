import Link from "next/link";
import { Check, Lock, ShieldCheck } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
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
  ResponsiveTable,
  Select,
  ToastBanner,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { assignRoleAction, revokeRoleAction } from "./actions";

export default async function AdminRolesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "roles.manage")) {
    return (
      <AccessDeniedPanel
        requiredPermission="roles.manage"
        description="Managing RBAC role templates and officer role assignments requires the roles.manage permission."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [
    { data: roles },
    { data: permissions },
    { data: rolePermissions },
    { data: assignments },
    { data: members },
    { data: committees },
  ] = await Promise.all([
    supabase.from("roles").select("*").order("name"),
    supabase.from("permissions").select("*").order("module").order("code"),
    supabase.from("role_permissions").select("*"),
    supabase
      .from("role_assignments")
      .select("*")
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("member_profiles")
      .select("id, full_name, membership_number, membership_status")
      .order("full_name")
      .limit(500),
    supabase.from("committees").select("id, name").order("name"),
  ]);

  const roleMap = new Map((roles ?? []).map((r) => [r.id, r]));
  const memberMap = new Map((members ?? []).map((m) => [m.id, m]));
  const committeeMap = new Map((committees ?? []).map((c) => [c.id, c.name]));
  const rpSet = new Set(
    (rolePermissions ?? []).map((rp) => `${rp.role_id}:${rp.permission_id}`),
  );

  const assignableRoles = (roles ?? []).filter((r) => r.slug !== "member");
  const matrixRoles = roles ?? [];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Roles, Permissions & RBAC Matrix"
        description="Review the executive and operational role templates, enforce strict welfare confidentiality isolation, and assign or revoke officer roles."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Roles & RBAC" },
        ]}
        badges={
          <>
            <Badge variant="neutral">{roles?.length ?? 0} roles</Badge>
            <Badge variant="neutral">{permissions?.length ?? 0} permissions</Badge>
          </>
        }
        successMessage={successMessage}
        errorMessage={errorMessage}
      />

      <ToastBanner
        variant="warning"
        title="Strict Confidential Welfare Isolation"
        message="By governance design, Super Admin and President do NOT hold welfare.manage or enquiries.manage_sensitive. Only the Welfare Officer role holds those permissions."
      />

      {/* Assign Role Form */}
      <Card>
        <CardHeader>
          <CardTitle>Assign Officer Role</CardTitle>
          <CardDescription>
            Grant an executive or operational role to a registered user. All changes are recorded in the immutable audit log.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={assignRoleAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <FormField id="assign-member" label="Member / User" required>
              <Select
                name="user_id"
                required
                placeholder="Select user..."
                options={(members ?? []).map((m) => ({
                  value: m.id,
                  label: `${m.full_name || "Unnamed"} (${m.membership_number ?? m.membership_status})`,
                }))}
              />
            </FormField>

            <FormField id="assign-role" label="Role Template" required>
              <Select
                name="role_id"
                required
                placeholder="Select role..."
                options={assignableRoles.map((r) => ({
                  value: r.id,
                  label: r.name,
                }))}
              />
            </FormField>

            <FormField id="assign-scope" label="Scope Type">
              <Select
                name="scope_type"
                defaultValue="global"
                options={[
                  { value: "global", label: "Global Association" },
                  { value: "committee", label: "Committee Scoped" },
                ]}
              />
            </FormField>

            <FormField id="assign-scope-id" label="Committee (If Committee Scoped)">
              <Select
                name="scope_id"
                placeholder="None (Global)"
                options={(committees ?? []).map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            </FormField>

            <FormField id="assign-ends" label="Term End (Optional)">
              <Input name="ends_at" type="date" />
            </FormField>

            <div className="sm:col-span-2 lg:col-span-4">
              <ActionSubmitButton
                pendingLabel="Assigning role..."
                className="w-full sm:w-auto"
              >
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                <span>Assign Role</span>
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Active Role Assignments */}
      <Card>
        <CardHeader>
          <CardTitle>Active Role Assignments</CardTitle>
          <CardDescription>
            Currently active (non-revoked) role assignments across the platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Active role assignments"
            srOnlyCaption
            data={assignments ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="No active role assignments"
                description="Assign an officer role above to delegate administrative capabilities."
              />
            }
            columns={[
              {
                key: "user",
                header: "User",
                render: (row) => {
                  const member = memberMap.get(row.user_id);
                  return (
                    <div className="min-w-0">
                      <p className="break-all font-semibold text-ink">
                        <Link
                          href={`/admin/members/${row.user_id}`}
                          className="hover:text-forest hover:underline"
                        >
                          {member?.full_name || row.user_id}
                        </Link>
                      </p>
                      <p className="text-xs text-muted">
                        {member?.membership_number ?? row.user_id.slice(0, 8)}
                      </p>
                    </div>
                  );
                },
              },
              {
                key: "role",
                header: "Assigned Role",
                render: (row) => {
                  const role = roleMap.get(row.role_id);
                  const isWelfare = role?.slug === "welfare_officer";
                  return (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={isWelfare ? "gold" : "forest"}>
                        {role?.name ?? "Unknown Role"}
                      </Badge>
                    </div>
                  );
                },
              },
              {
                key: "scope",
                header: "Scope & Dates",
                render: (row) => (
                  <div className="text-xs text-muted">
                    <p className="break-all font-medium text-ink">
                      {row.scope_type}
                      {row.scope_id
                        ? ` (${committeeMap.get(row.scope_id) ?? row.scope_id})`
                        : ""}
                    </p>
                    <p>Started {formatDateTime(row.starts_at)}</p>
                    {row.ends_at && <p>Ends {formatDateTime(row.ends_at)}</p>}
                  </div>
                ),
              },
              {
                key: "revoke",
                header: "Action",
                render: (row) => {
                  const role = roleMap.get(row.role_id);
                  if (role?.slug === "member") {
                    return <span className="text-xs text-muted">Base role</span>;
                  }
                  return (
                    <form action={revokeRoleAction}>
                      <input type="hidden" name="assignment_id" value={row.id} />
                      <ActionSubmitButton
                        variant="danger"
                        size="sm"
                        pendingLabel="Revoking..."
                        confirmMessage={`Revoke "${role?.name ?? "this role"}" from ${memberMap.get(row.user_id)?.full_name ?? "this user"}?`}
                      >
                        Revoke
                      </ActionSubmitButton>
                    </form>
                  );
                },
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Role Templates */}
      <Card>
        <CardHeader>
          <CardTitle>Role Templates ({matrixRoles.length})</CardTitle>
          <CardDescription>
            Executive and administrative role templates configured for TPYA governance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {matrixRoles.map((role) => (
              <div
                key={role.id}
                className="rounded-xl border border-border bg-canvas p-4 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display font-semibold text-ink">{role.name}</p>
                  <div className="flex gap-1">
                    {role.slug === "welfare_officer" && (
                      <Badge variant="warning">Confidential Isolation</Badge>
                    )}
                  </div>
                </div>
                <p className="text-xs font-mono text-muted">{role.slug}</p>
                <p className="text-xs text-muted leading-relaxed">
                  {role.description || "No description"}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Full Role-Permission Matrix */}
      <Card>
        <CardHeader>
          <CardTitle>Role-Permission Matrix</CardTitle>
          <CardDescription>
            Scroll horizontally on compact screens to inspect all 29 granular permissions across all 11 roles.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="table-scroll-wrapper"
            tabIndex={0}
            role="region"
            aria-label="Role permission matrix"
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">Permission</th>
                  {matrixRoles.map((r) => (
                    <th key={r.id} scope="col">
                      {r.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(permissions ?? []).map((perm) => {
                  const isConfidential =
                    perm.code === "welfare.manage" ||
                    perm.code === "enquiries.manage_sensitive";
                  return (
                    <tr key={perm.id}>
                      <th scope="row">
                        <div className="space-y-0.5 min-w-[190px]">
                          <div className="flex items-center gap-1.5">
                            <code className="text-xs font-semibold text-forest-dark">
                              {perm.code}
                            </code>
                            {isConfidential && (
                              <Badge variant="warning">Isolated</Badge>
                            )}
                          </div>
                          <p className="text-xs font-normal text-muted">
                            {perm.description}
                          </p>
                        </div>
                      </th>
                      {matrixRoles.map((role) => {
                        const granted = rpSet.has(`${role.id}:${perm.id}`);
                        return (
                          <td key={`${perm.id}-${role.id}`} className="text-center">
                            {granted ? (
                              <span
                                className="inline-flex size-7 items-center justify-center rounded-full bg-[#e8f5ec] text-[#14532d]"
                                title={`${role.name} has ${perm.code}`}
                              >
                                <Check className="size-4" aria-hidden="true" />
                                <span className="sr-only">Granted</span>
                              </span>
                            ) : (
                              <span
                                className="inline-flex size-7 items-center justify-center rounded-full text-muted/40"
                                title={`${role.name} does not have ${perm.code}`}
                              >
                                <Lock className="size-3.5" aria-hidden="true" />
                                <span className="sr-only">Denied</span>
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
