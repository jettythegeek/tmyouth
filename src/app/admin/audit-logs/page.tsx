import { Search, Shield } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  FormField,
  Input,
  Pagination,
  ResponsiveTable,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  AdminPageHeader,
  getPageNumber,
  getSearchParamValue,
} from "@/components/admin";

const PAGE_SIZE = 25;

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "audit.view")) {
    return (
      <AccessDeniedPanel
        requiredPermission="audit.view"
        description="Viewing the immutable platform audit log requires the audit.view permission."
      />
    );
  }

  const entityFilter = getSearchParamValue(sp.entity).trim();
  const actionFilter = getSearchParamValue(sp.action).trim();
  const q = getSearchParamValue(sp.q).trim();
  const currentPage = getPageNumber(sp.page);

  const supabase = await createClient();
  let query = supabase
    .from("audit_logs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (entityFilter) {
    query = query.ilike("entity_type", `%${entityFilter}%`);
  }
  if (actionFilter) {
    query = query.ilike("action", `%${actionFilter}%`);
  }
  if (q) {
    query = query.ilike("summary", `%${q}%`);
  }

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data: logs, count, error } = await query.range(from, to);

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Immutable Audit Logs"
        description="Append-only governance audit trail of role assignments, membership decisions, content publishing, exports, and settings updates."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Audit Logs" },
        ]}
        badges={<Badge variant="neutral">{count ?? 0} total entries</Badge>}
        errorMessage={error?.message}
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          <form
            method="GET"
            action="/admin/audit-logs"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
          >
            <FormField id="audit-entity" label="Entity Type">
              <Input
                name="entity"
                defaultValue={entityFilter}
                placeholder="e.g. member_profile, role"
              />
            </FormField>
            <FormField id="audit-action" label="Action">
              <Input
                name="action"
                defaultValue={actionFilter}
                placeholder="e.g. approved, published"
              />
            </FormField>
            <FormField id="audit-q" label="Summary Search">
              <Input name="q" defaultValue={q} placeholder="Search summary..." />
            </FormField>
            <Button type="submit" fullWidth>
              <Search className="size-4" aria-hidden="true" />
              <span>Filter Logs</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <ResponsiveTable
        caption="Immutable platform audit logs"
        data={logs ?? []}
        getRowKey={(row) => row.id}
        emptyState={
          <EmptyState
            icon={<Shield className="size-6" />}
            title="No audit log entries match your filters"
            description="Try clearing your search filters to view recent activity."
          />
        }
        columns={[
          {
            key: "action",
            header: "Action",
            render: (row) => (
              <Badge variant="neutral" className="break-all">
                {row.action}
              </Badge>
            ),
          },
          {
            key: "entity",
            header: "Entity",
            render: (row) => (
              <div className="min-w-0 text-xs">
                <p className="font-semibold text-ink break-all">
                  {row.entity_type}
                </p>
                {row.entity_id && (
                  <p className="font-mono text-muted">
                    {row.entity_id.slice(0, 12)}
                  </p>
                )}
              </div>
            ),
          },
          {
            key: "summary",
            header: "Summary",
            render: (row) => (
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm text-ink break-words">{row.summary}</p>
                {row.actor_id && (
                  <p className="text-xs font-mono text-muted">
                    Actor: {row.actor_id.slice(0, 8)}
                  </p>
                )}
              </div>
            ),
          },
          {
            key: "timestamp",
            header: "Timestamp",
            render: (row) => (
              <span className="text-xs text-muted whitespace-nowrap">
                {formatDateTime(row.created_at)}
              </span>
            ),
          },
        ]}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        basePath="/admin/audit-logs"
        searchParams={sp}
      />
    </div>
  );
}
