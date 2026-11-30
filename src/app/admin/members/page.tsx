import Link from "next/link";
import { Download, Eye, Search, Users } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDate, getRealEmail } from "@/lib/format";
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
  { value: "verified", label: "Verified / Active" },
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
    const safeQ = searchQuery.replaceAll(",", " ").replace(/^@+/, "");
    query = query.or(
      `full_name.ilike.%${safeQ}%,username.ilike.%${safeQ}%,membership_number.ilike.%${safeQ}%,occupation.ilike.%${safeQ}%`,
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
          .select(
            "user_id, email, phone, whatsapp_number, street_name, house_number, estate_zone, residency_status",
          )
          .in("user_id", memberIds)
      : { data: [] };

  const privateMap = new Map((privateRows ?? []).map((p) => [p.user_id, p]));
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  const exportParams = new URLSearchParams();
  if (searchQuery) exportParams.set("q", searchQuery);
  if (statusFilter && statusFilter !== "all") {
    exportParams.set("status", statusFilter);
  }
  const exportHref = exportParams.toString()
    ? `/api/admin/export/members?${exportParams.toString()}`
    : "/api/admin/export/members";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Member Registry"
        description="Search members, inspect complete profiles, reissue QR ID cards, and manage active/suspended status with mandatory audit reasons."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Members" },
        ]}
        badges={
          <>
            <Badge variant="neutral" className="bg-white/10 text-white">
              {count ?? 0} matching members
            </Badge>
            <Badge
              variant={canViewPrivate ? "gold" : "neutral"}
              className="bg-white/15 text-white"
            >
              {canViewPrivate
                ? "Private residency access enabled"
                : "Public profile fields only"}
            </Badge>
          </>
        }
        actions={
          <a
            href={exportHref}
            className={buttonStyles({
              variant: "outline",
              size: "sm",
              className: "w-full sm:w-auto",
            })}
          >
            <Download className="size-4" aria-hidden="true" />
            <span>
              {searchQuery || statusFilter !== "all"
                ? "Export Filtered CSV"
                : "Export Members CSV"}
            </span>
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
            <FormField
              id="member-search"
              label="Search Name, @Username, ID, or Occupation"
            >
              <Input
                name="q"
                defaultValue={searchQuery}
                placeholder="e.g. TPYA-000001, @ada, or Ada"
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
              {(searchQuery || statusFilter !== "all") && (
                <Link
                  href="/admin/members"
                  className={buttonStyles({ variant: "outline" })}
                >
                  Clear
                </Link>
              )}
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
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/admin/members/${row.id}`}
                    className="font-semibold text-[#1C4425] hover:text-[#D64215] hover:underline"
                  >
                    {row.full_name || "Unnamed User"}
                  </Link>
                  {row.username && (
                    <Badge variant="neutral">@{row.username}</Badge>
                  )}
                </div>
                <p className="text-xs text-muted">
                  <span className="font-mono">
                    {row.membership_number ?? "No ID issued"}
                  </span>{" "}
                  · Joined {formatDate(row.created_at)}
                </p>
                <Link
                  href={`/admin/members/${row.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#D64215] hover:underline"
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  <span>Inspect Full Profile</span>
                </Link>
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
              <div className="space-y-0.5 text-xs text-muted">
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
                    const realEmail = getRealEmail(priv?.email);
                    return (
                      <div className="min-w-0 space-y-0.5 text-xs text-muted">
                        <p className="break-all">
                          {realEmail || "No email provided"}
                        </p>
                        <p>{priv?.phone || "No phone"}</p>
                        <p className="break-words">
                          {priv?.street_name
                            ? `House ${priv.house_number ?? "?"}, ${priv.street_name}${priv.estate_zone ? ` (${priv.estate_zone})` : ""}`
                            : "Address not entered"}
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
                  header: "Quick Status Action",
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
                          { value: "verified", label: "Verified / Active" },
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
                        confirmMessage={`Confirm changing membership status for ${row.full_name || "this member"}?`}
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
              Updating member status (Verified / Suspended / Inactive) requires
              the <code>members.manage_status</code> permission.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
