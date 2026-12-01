import Link from "next/link";
import {
  ClipboardList,
  Flag,
  MessageSquare,
  Package,
  Search,
  Wrench,
} from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import {
  formatListingPrice,
  getListingCategoryLabel,
} from "@/lib/listing-options";
import { ListingMetaBadges } from "@/components/marketplace/ListingMetaBadges";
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
  ResponsiveTable,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  handleListingReportAction,
  moderateConversationAction,
  moderateListingAction,
} from "./actions";

const LISTING_TABS = [
  { key: "all", label: "All Listings" },
  { key: "pending_review", label: "Pending Review" },
  { key: "published", label: "Published" },
  { key: "suspended", label: "Suspended" },
  { key: "rejected", label: "Rejected" },
] as const;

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
        description="Moderating marketplace listings, buyer-seller conversations, and community listing reports requires marketplace.moderate."
      />
    );
  }

  const listingStatus = getSearchParamValue(sp.status, "all");
  const q = getSearchParamValue(sp.q).trim();
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();

  let listingsQuery = supabase
    .from("business_listings")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (listingStatus !== "all") {
    listingsQuery = listingsQuery.eq("status", listingStatus);
  }
  if (q) {
    const safeQ = q.replaceAll(",", " ");
    listingsQuery = listingsQuery.or(
      `title.ilike.%${safeQ}%,description.ilike.%${safeQ}%`,
    );
  }

  const [
    { data: reports, error: reportsErr },
    { data: listings, error: listingsErr },
    { data: businesses },
    { data: conversations },
  ] = await Promise.all([
    supabase
      .from("listing_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(60),
    listingsQuery,
    supabase.from("businesses").select("id, name, slug"),
    supabase
      .from("marketplace_conversations")
      .select("*")
      .order("last_message_at", { ascending: false })
      .limit(30),
  ]);

  const bizMap = new Map((businesses ?? []).map((b) => [b.id, b]));
  const listingTitleMap = new Map(
    (listings ?? []).map((l) => [l.id, l.title]),
  );

  // Fetch any reported listing titles not in the filtered listings slice
  const missingListingIds = Array.from(
    new Set(
      (reports ?? [])
        .map((r) => r.listing_id)
        .filter((id): id is string => typeof id === "string" && !listingTitleMap.has(id)),
    ),
  );
  if (missingListingIds.length > 0) {
    const { data: extraListings } = await supabase
      .from("business_listings")
      .select("id, title")
      .in("id", missingListingIds);
    for (const l of extraListings ?? []) {
      listingTitleMap.set(l.id, l.title);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Marketplace Listings, Reports & Chats"
        description="Resolve community abuse reports, moderate product/service listings, and oversee buyer-seller marketplace threads."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Listings & Chats" },
        ]}
        badges={
          <>
            <Badge variant="warning" className="bg-[#FEB835]/20 text-white">
              {(reports ?? []).filter((r) => r.status === "open").length} open
              reports
            </Badge>
            <Badge variant="neutral" className="bg-white/10 text-white">
              {listings?.length ?? 0} listings
            </Badge>
            <Badge variant="neutral" className="bg-white/10 text-white">
              {conversations?.length ?? 0} chat threads
            </Badge>
          </>
        }
        successMessage={successMessage}
        errorMessage={
          errorMessage || reportsErr?.message || listingsErr?.message
        }
      />

      {/* Reports Queue */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flag className="size-5 text-[#b42318]" aria-hidden="true" />
            <span>Community Listing Reports</span>
          </CardTitle>
          <CardDescription>
            Review open reports (open &rarr; reviewing &rarr; resolved |
            dismissed) with mandatory resolution notes.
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
              {reports.map((report) => {
                const biz = report.business_id
                  ? bizMap.get(report.business_id)
                  : null;
                const reportedListing = report.listing_id
                  ? listingTitleMap.get(report.listing_id)
                  : null;
                return (
                  <div
                    key={report.id}
                    className="space-y-3 rounded-xl border border-border bg-canvas p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="break-words font-semibold text-ink">
                            {report.reason}
                          </p>
                          <StatusBadge status={report.status} />
                        </div>
                        <p className="break-all text-xs text-muted">
                          Business:{" "}
                          {biz ? (
                            <Link
                              href={`/marketplace/${biz.slug}`}
                              target="_blank"
                              className="font-semibold text-forest hover:underline"
                            >
                              {biz.name}
                            </Link>
                          ) : (
                            report.business_id ?? "—"
                          )}
                          {reportedListing ? ` · Item: ${reportedListing}` : ""}
                          {" · "}Reported {formatDateTime(report.created_at)}
                        </p>
                      </div>

                      {report.status === "open" && (
                        <form action={handleListingReportAction}>
                          <input
                            type="hidden"
                            name="report_id"
                            value={report.id}
                          />
                          <input
                            type="hidden"
                            name="next_status"
                            value="reviewing"
                          />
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
                        <strong>Resolution Note:</strong>{" "}
                        {report.resolution_note}
                      </p>
                    )}

                    {(report.status === "open" ||
                      report.status === "reviewing") && (
                      <form
                        action={handleListingReportAction}
                        className="grid grid-cols-1 gap-3 border-t border-border pt-3 lg:grid-cols-3 lg:items-end"
                      >
                        <input
                          type="hidden"
                          name="report_id"
                          value={report.id}
                        />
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
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Listings Table */}
      <Card>
        <CardHeader className="space-y-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList
                className="size-5 text-forest"
                aria-hidden="true"
              />
              <span>Business Listings Moderation</span>
            </CardTitle>
            <CardDescription>
              Filter and publish, reject, or suspend individual product and
              service listings.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <nav
              aria-label="Listing status filter"
              className="flex flex-wrap gap-2"
            >
              {LISTING_TABS.map((tab) => (
                <Link
                  key={tab.key}
                  href={`/admin/listings?status=${tab.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                  className={buttonStyles({
                    variant: listingStatus === tab.key ? "primary" : "outline",
                    size: "sm",
                  })}
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
            <form
              method="GET"
              action="/admin/listings"
              className="flex w-full gap-2 sm:w-auto"
            >
              <input type="hidden" name="status" value={listingStatus} />
              <Input
                name="q"
                defaultValue={q}
                placeholder="Search listings..."
                aria-label="Search listings"
                className="sm:w-52"
              />
              <Button type="submit" variant="outline" size="sm">
                <Search className="size-4" aria-hidden="true" />
                <span>Search</span>
              </Button>
            </form>
          </div>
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
                description="Product and service listings matching your filter will appear here."
              />
            }
            columns={[
              {
                key: "title",
                header: "Listing",
                render: (row) => {
                  const biz = bizMap.get(row.business_id);
                  const isService = row.listing_type === "service";
                  const categoryLabel = getListingCategoryLabel(row.category);
                  return (
                    <div className="space-y-1.5">
                      <div className="flex items-start gap-2.5">
                        {row.images[0] && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={row.images[0]}
                            alt={row.title}
                            className="size-10 shrink-0 rounded-lg border border-border object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={isService ? "info" : "forest"}>
                              {isService ? (
                                <Wrench
                                  className="size-3 shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Package
                                  className="size-3 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span>{isService ? "Service" : "Product"}</span>
                            </Badge>
                            {categoryLabel && (
                              <Badge variant="neutral">{categoryLabel}</Badge>
                            )}
                          </div>
                          <p className="mt-1 font-semibold text-ink">
                            {row.title}
                          </p>
                          <p className="text-xs text-muted">
                            {biz?.name ?? "Unknown Business"}
                          </p>
                        </div>
                      </div>
                      <ListingMetaBadges item={row} variant="compact" />
                    </div>
                  );
                },
              },
              {
                key: "price",
                header: "Price",
                render: (row) => (
                  <span className="text-sm font-medium text-ink">
                    {formatListingPrice(row)}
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
                        <input
                          type="hidden"
                          name="next_status"
                          value="published"
                        />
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
                        <input
                          type="hidden"
                          name="next_status"
                          value="rejected"
                        />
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
                        <input
                          type="hidden"
                          name="next_status"
                          value="suspended"
                        />
                        <ActionSubmitButton
                          variant="danger"
                          size="sm"
                          confirmMessage={`Suspend listing "${row.title}"?`}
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

      {/* Marketplace Conversations Oversight */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="size-5 text-forest" aria-hidden="true" />
            <span>Marketplace Buyer-Seller Conversations</span>
          </CardTitle>
          <CardDescription>
            Oversight of recent buyer enquiries across youth businesses. Close
            abusive or spam threads immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Marketplace buyer-seller conversations"
            srOnlyCaption
            data={conversations ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="No marketplace conversations yet"
                description="Buyer-to-seller enquiries sent via the marketplace will appear here."
              />
            }
            columns={[
              {
                key: "subject",
                header: "Thread & Business",
                render: (row) => {
                  const biz = bizMap.get(row.business_id);
                  return (
                    <div className="space-y-0.5">
                      <p className="font-semibold text-ink">{row.subject}</p>
                      <p className="text-xs text-muted">
                        Business: {biz?.name ?? "Business"} · Buyer:{" "}
                        {row.buyer_name}
                      </p>
                      {row.last_message_preview && (
                        <p className="line-clamp-2 text-xs text-ink/80">
                          “{row.last_message_preview}”
                        </p>
                      )}
                    </div>
                  );
                },
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
              {
                key: "activity",
                header: "Last Activity",
                render: (row) => (
                  <span className="text-xs text-muted whitespace-nowrap">
                    {formatDateTime(row.last_message_at)}
                  </span>
                ),
              },
              {
                key: "action",
                header: "Moderation",
                render: (row) => (
                  <form action={moderateConversationAction}>
                    <input
                      type="hidden"
                      name="conversation_id"
                      value={row.id}
                    />
                    <input
                      type="hidden"
                      name="next_status"
                      value={row.status === "open" ? "closed" : "open"}
                    />
                    <ActionSubmitButton
                      variant={row.status === "open" ? "danger" : "outline"}
                      size="sm"
                      confirmMessage={
                        row.status === "open"
                          ? `Close conversation "${row.subject}" so neither party can send further messages?`
                          : undefined
                      }
                    >
                      {row.status === "open" ? "Close Thread" : "Reopen"}
                    </ActionSubmitButton>
                  </form>
                ),
              },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
