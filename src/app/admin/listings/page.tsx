import { ClipboardList, Flag } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime, formatNgn } from "@/lib/format";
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
  StatusBadge,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { handleListingReportAction, moderateListingAction } from "./actions";

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "marketplace.moderate")) {
    return (
      <AccessDeniedPanel
        requiredPermission="marketplace.moderate"
        description="Moderating marketplace listings and handling community listing reports requires marketplace.moderate."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [{ data: reports, error: reportsErr }, { data: listings, error: listingsErr }, { data: businesses }] =
    await Promise.all([
      supabase
        .from("listing_reports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("business_listings")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60),
      supabase.from("businesses").select("id, name"),
    ]);

  const bizNameMap = new Map((businesses ?? []).map((b) => [b.id, b.name]));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Marketplace Listings & Reports"
        description="Moderate product/service listings and resolve community abuse or accuracy reports."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Listings & Reports" },
        ]}
        badges={
          <>
            <Badge variant="warning">
              {(reports ?? []).filter((r) => r.status === "open").length} open reports
            </Badge>
            <Badge variant="neutral">{listings?.length ?? 0} listings</Badge>
          </>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || reportsErr?.message || listingsErr?.message}
      />

      {/* Reports Queue */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flag className="size-5 text-[#b42318]" aria-hidden="true" />
            <span>Community Listing Reports</span>
          </CardTitle>
          <CardDescription>
            Review open reports (`open → reviewing → resolved | dismissed`) with mandatory resolution notes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!reports || reports.length === 0 ? (
            <EmptyState
              title="No listing reports submitted"
              description="Reported businesses or items will appear here for moderation."
            />
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="rounded-xl border border-border bg-canvas p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="break-words font-semibold text-ink">{report.reason}</p>
                        <StatusBadge status={report.status} />
                      </div>
                      <p className="break-all text-xs text-muted">
                        Business:{" "}
                        {report.business_id
                          ? bizNameMap.get(report.business_id) ?? report.business_id
                          : "—"}
                        {" · "}Reported {formatDateTime(report.created_at)}
                      </p>
                    </div>

                    {report.status === "open" && (
                      <form action={handleListingReportAction}>
                        <input type="hidden" name="report_id" value={report.id} />
                        <input type="hidden" name="next_status" value="reviewing" />
                        <ActionSubmitButton variant="secondary" size="sm">
                          Mark Reviewing
                        </ActionSubmitButton>
                      </form>
                    )}
                  </div>

                  {report.details && (
                    <p className="text-sm text-ink">{report.details}</p>
                  )}

                  {report.resolution_note && (
                    <p className="text-xs text-muted">
                      <strong>Resolution Note:</strong> {report.resolution_note}
                    </p>
                  )}

                  {(report.status === "open" || report.status === "reviewing") && (
                    <form
                      action={handleListingReportAction}
                      className="grid grid-cols-1 gap-3 border-t border-border pt-3 lg:grid-cols-3 lg:items-end"
                    >
                      <input type="hidden" name="report_id" value={report.id} />
                      <FormField
                        id={`res-note-${report.id}`}
                        label="Resolution Note"
                        required
                        className="lg:col-span-2"
                      >
                        <Input
                          name="resolution_note"
                          required
                          placeholder="Action taken or reason for dismissal..."
                        />
                      </FormField>
                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        <ActionSubmitButton
                          name="next_status"
                          value="resolved"
                          variant="primary"
                          size="sm"
                          className="w-full sm:w-auto sm:flex-1"
                        >
                          Resolve
                        </ActionSubmitButton>
                        <ActionSubmitButton
                          name="next_status"
                          value="dismissed"
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto sm:flex-1"
                        >
                          Dismiss
                        </ActionSubmitButton>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Listings Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="size-5 text-forest" aria-hidden="true" />
            <span>Business Listings Moderation</span>
          </CardTitle>
          <CardDescription>
            Publish, reject, or suspend individual product and service listings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Business listings moderation table"
            srOnlyCaption
            data={listings ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="No listings found"
                description="Product and service listings created by youth businesses will appear here."
              />
            }
            columns={[
              {
                key: "title",
                header: "Listing",
                render: (row) => (
                  <div>
                    <p className="font-semibold text-ink">{row.title}</p>
                    <p className="text-xs text-muted">
                      {bizNameMap.get(row.business_id) ?? "Unknown Business"}
                    </p>
                  </div>
                ),
              },
              {
                key: "price",
                header: "Price",
                render: (row) => (
                  <span className="text-sm font-medium text-ink">
                    {row.price_on_request
                      ? "Price on request"
                      : formatNgn(row.price_ngn)}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
              {
                key: "actions",
                header: "Moderation",
                render: (row) => (
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {row.status !== "published" && (
                      <form action={moderateListingAction}>
                        <input type="hidden" name="id" value={row.id} />
                        <input type="hidden" name="next_status" value="published" />
                        <ActionSubmitButton
                          variant="primary"
                          size="sm"
                          className="w-full sm:w-auto"
                        >
                          Publish
                        </ActionSubmitButton>
                      </form>
                    )}
                    {row.status === "pending_review" && (
                      <form action={moderateListingAction}>
                        <input type="hidden" name="id" value={row.id} />
                        <input type="hidden" name="next_status" value="rejected" />
                        <ActionSubmitButton
                          variant="secondary"
                          size="sm"
                          className="w-full sm:w-auto"
                        >
                          Reject
                        </ActionSubmitButton>
                      </form>
                    )}
                    {row.status !== "suspended" && (
                      <form action={moderateListingAction}>
                        <input type="hidden" name="id" value={row.id} />
                        <input type="hidden" name="next_status" value="suspended" />
                        <ActionSubmitButton
                          variant="danger"
                          size="sm"
                          className="w-full sm:w-auto"
                        >
                          Suspend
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
