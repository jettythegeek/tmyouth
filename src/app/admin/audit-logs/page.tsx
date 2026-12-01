import Link from "next/link";
import { Download, Search, Shield } from "@/components/icons";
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
  buttonStyles,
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
  const fromDate = getSearchParamValue(sp.from).trim();
  const toDate = getSearchParamValue(sp.to).trim();
  const currentPage = getPageNumber(sp.page);
  const canReadMembers = hasPermission(ctx.permissions, "members.read");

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
  if (fromDate) {
    query = query.gte("created_at", `${fromDate}T00:00:00.000Z`);
  }
  if (toDate) {
    query = query.lte("created_at", `${toDate}T23:59:59.999Z`);
  }

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data: logs, count, error } = await query.range(from, to);

  const actorIds = Array.from(
    new Set(
      (logs ?? [])
        .map((l) => l.actor_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const { data: actorProfiles } =
    actorIds.length > 0 && canReadMembers
      ? await supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .in("id", actorIds)
      : { data: [] };
  const actorMap = new Map(
    (actorProfiles ?? []).map((p) => [p.id, p]),
  );

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const hasFilters = Boolean(
    entityFilter || actionFilter || q || fromDate || toDate,
  );

  const exportParams = new URLSearchParams();
  if (entityFilter) exportParams.set("entity", entityFilter);
  if (actionFilter) exportParams.set("action", actionFilter);
  if (q) exportParams.set("q", q);
  if (fromDate) exportParams.set("from", fromDate);
  if (toDate) exportParams.set("to", toDate);
  const exportHref = exportParams.toString()
    ? `/api/admin/export/audit-logs?${exportParams.toString()}`
    : "/api/admin/export/audit-logs";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Immutable Audit Logs"
        description="Append-only governance audit trail of role assignments, membership decisions, content publishing, exports, and settings updates."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Audit Logs" },
        ]}
        badges={
          <Badge variant="neutral" className="bg-white/10 text-white">
            {count ?? 0} matching entries
          </Badge>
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
            <span>Export Audit CSV</span>
          </a>
        }
        errorMessage={error?.message}
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          <form
            method="GET"
            action="/admin/audit-logs"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
          >
            <FormField id="audit-entity" label="Entity Type">
              <Input
                name="entity"
                defaultValue={entityFilter}
                placeholder="e.g. member_profile"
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
            <FormField id="audit-from" label="From Date">
              <Input name="from" type="date" defaultValue={fromDate} />
            </FormField>
            <FormField id="audit-to" label="To Date">
              <Input name="to" type="date" defaultValue={toDate} />
            </FormField>
            <div className="flex gap-2">
              <Button type="submit" fullWidth>
                <Search className="size-4" aria-hidden="true" />
                <span>Filter</span>
              </Button>
              {hasFilters && (
                <Link
                  href="/admin/audit-logs"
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
              <Badge variant="forest" className="break-all">
                {row.action}
              </Badge>
            ),
          },
          {
            key: "entity",
            header: "Entity",
            render: (row) => (
              <div className="min-w-0 text-xs">
                <p className="break-all font-semibold text-ink">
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
            header: "Summary & Metadata",
            render: (row) => {
              const actor = row.actor_id ? actorMap.get(row.actor_id) : null;
              const hasMetadata =
                row.metadata &&
                typeof row.metadata === "object" &&
                !Array.isArray(row.metadata) &&
                Object.keys(row.metadata).length > 0;
              return (
                <div className="min-w-0 space-y-1">
                  <p className="break-words text-sm text-ink">{row.summary}</p>
                  {row.actor_id && (
                    <p className="text-xs text-muted">
                      Actor:{" "}
                      {actor ? (
                        <Link
                          href={`/admin/members/${actor.id}`}
                          className="font-semibold text-forest hover:underline"
                        >
                          {actor.full_name}
                          {actor.membership_number
                            ? ` (${actor.membership_number})`
                            : ""}
                        </Link>
                      ) : (
                        <span className="font-mono">
                          {row.actor_id.slice(0, 8)}
                        </span>
                      )}
                    </p>
                  )}
                  {hasMetadata && (
                    <details className="text-xs">
                      <summary className="cursor-pointer font-semibold text-muted hover:text-ink">
                        Inspect metadata
                      </summary>
                      <pre className="mt-1 max-w-md overflow-x-auto rounded-lg border border-border bg-canvas p-2 font-mono text-[11px] text-ink">
                        {JSON.stringify(row.metadata, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              );
            },
          },
          {
            key: "timestamp",
            header: "Timestamp",
            render: (row) => (
              <span className="whitespace-nowrap text-xs text-muted">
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
