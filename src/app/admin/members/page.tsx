import { Download, Search, Users } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Pagination,
  ResponsiveTable,
  Select,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getPageNumber,
  getSearchParamValue,
} from "@/components/admin";
import { updateMemberStatusAction } from "./actions";

const PAGE_SIZE = 25;

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "verified", label: "Verified" },
  { value: "pending_review", label: "Pending Review" },
  { value: "clarification_requested", label: "Clarification Requested" },
  { value: "applicant", label: "Applicant" },
  { value: "visitor", label: "Visitor" },
  { value: "suspended", label: "Suspended" },
  { value: "inactive", label: "Inactive" },
  { value: "rejected", label: "Rejected" },
];

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "members.read")) {
    return (
      <AccessDeniedPanel
        requiredPermission="members.read"
        description="Viewing the member register requires the members.read permission."
      />
    );
  }

  const canViewPrivate = hasPermission(ctx.permissions, "members.view_private");
  const canManageStatus = hasPermission(ctx.permissions, "members.manage_status");

  const searchQuery = getSearchParamValue(sp.q).trim();
  const statusFilter = getSearchParamValue(sp.status, "all");
  const currentPage = getPageNumber(sp.page);
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  let query = supabase
    .from("member_profiles")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (statusFilter !== "all") {
    query = query.eq("membership_status", statusFilter);
  }
  if (searchQuery) {
    const safeQ = searchQuery.replaceAll(",", " ");
    query = query.or(
      `full_name.ilike.%${safeQ}%,membership_number.ilike.%${safeQ}%,occupation.ilike.%${safeQ}%`,
    );
  }

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data: members, count, error } = await query.range(from, to);

  const memberIds = (members ?? []).map((m) => m.id);
  const { data: privateRows } =
    canViewPrivate && memberIds.length > 0
      ? await supabase
          .from("member_private_details")
          .select("user_id, email, phone, street_name, house_number, residency_status")
          .in("user_id", memberIds)
      : { data: [] };

  const privateMap = new Map((privateRows ?? []).map((p) => [p.user_id, p]));
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Member Registry"
        description="Search members, review verification status, and manage active/suspended status with mandatory audit reasons."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Members" },
        ]}
        badges={
          <>
            <Badge variant="neutral">{count ?? 0} total members</Badge>
            <Badge variant={canViewPrivate ? "gold" : "neutral"}>
              {canViewPrivate
                ? "Private residency access enabled"
                : "Public profile fields only"}
            </Badge>
          </>
        }
        actions={
          <a
            href="/api/admin/export/members"
            className={buttonStyles({
              variant: "outline",
              size: "sm",
              className: "w-full sm:w-auto",
            })}
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Export Members CSV</span>
          </a>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          <form
            method="GET"
            action="/admin/members"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end"
          >
            <FormField id="member-search" label="Search Name, ID, or Occupation">
              <Input
                name="q"
                defaultValue={searchQuery}
                placeholder="e.g. TPYA-000001 or Ada"
              />
            </FormField>
            <FormField id="member-status-filter" label="Membership Status">
              <Select
                name="status"
                defaultValue={statusFilter}
                options={STATUS_OPTIONS}
              />
            </FormField>
            <div className="flex gap-2">
              <Button type="submit" fullWidth>
                <Search className="size-4" aria-hidden="true" />
                <span>Filter Members</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <ResponsiveTable
        caption="TPYA member directory and status controls"
        data={members ?? []}
        getRowKey={(row) => row.id}
        emptyState={
          <EmptyState
            icon={<Users className="size-6" />}
            title="No members match your filter"
            description="Try clearing the search query or selecting All Statuses."
          />
        }
        columns={[
          {
            key: "member",
            header: "Member",
            render: (row) => (
              <div className="space-y-0.5">
                <p className="font-semibold text-ink">
                  {row.full_name || "Unnamed User"}
                </p>
                <p className="text-xs text-muted">
                  {row.membership_number ?? "No ID issued"} · Joined{" "}
                  {formatDate(row.created_at)}
                </p>
              </div>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (row) => <StatusBadge status={row.membership_status} />,
          },
          {
            key: "profile",
            header: "Occupation & Employment",
            render: (row) => (
              <div className="text-xs text-muted space-y-0.5">
                <p className="font-medium text-ink">
                  {row.occupation || "Not specified"}
                </p>
                <p>
                  {row.employment_status?.replaceAll("_", " ") || "—"}
                  {row.industry ? ` · ${row.industry}` : ""}
                </p>
              </div>
            ),
          },
          ...(canViewPrivate
            ? [
                {
                  key: "private",
                  header: "Contact & Address",
                  render: (row: NonNullable<typeof members>[number]) => {
                    const priv = privateMap.get(row.id);
                    return (
                      <div className="min-w-0 text-xs text-muted space-y-0.5">
                        <p className="break-all">{priv?.email || "—"}</p>
                        <p>{priv?.phone || "No phone"}</p>
                        <p className="break-words">
                          {priv?.street_name
                            ? `House ${priv.house_number ?? "?"}, ${priv.street_name}`
                            : "Address pending"}
                        </p>
                      </div>
                    );
                  },
                },
              ]
            : []),
          ...(canManageStatus
            ? [
                {
                  key: "actions",
                  header: "Status Action",
                  render: (row: NonNullable<typeof members>[number]) => (
                    <form
                      action={updateMemberStatusAction}
                      className="flex w-full flex-col gap-2 sm:min-w-[220px]"
                    >
                      <input type="hidden" name="user_id" value={row.id} />
                      <Select
                        name="new_status"
                        aria-label={`New status for ${row.full_name || "member"}`}
                        defaultValue={
                          row.membership_status === "verified"
                            ? "suspended"
                            : "verified"
                        }
                        options={[
                          { value: "verified", label: "Verified" },
                          { value: "suspended", label: "Suspended" },
                          { value: "inactive", label: "Inactive" },
                        ]}
                      />
                      <Input
                        name="reason"
                        required
                        aria-label={`Reason for changing ${row.full_name || "member"} status`}
                        placeholder="Mandatory audit reason..."
                      />
                      <ActionSubmitButton
                        variant="outline"
                        size="sm"
                        pendingLabel="Saving..."
                        className="w-full sm:w-auto"
                      >
                        Update Status
                      </ActionSubmitButton>
                    </form>
                  ),
                },
              ]
            : []),
        ]}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        basePath="/admin/members"
        searchParams={sp}
      />

      {!canManageStatus && (
        <Card>
          <CardHeader className="pb-4 sm:pb-6">
            <CardTitle className="text-base">Read-Only Member View</CardTitle>
            <CardDescription>
              Updating member status (Verified / Suspended / Inactive) requires the{" "}
              <code>members.manage_status</code> permission.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
