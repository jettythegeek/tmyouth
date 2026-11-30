import Link from "next/link";
import { ExternalLink, Search, Star, Store } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { BUSINESS_CATEGORY_LABELS, formatDateTime } from "@/lib/format";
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
  moderateBusinessAction,
  toggleFeatureBusinessAction,
} from "./actions";

const STATUS_TABS = [
  { key: "pending_review", label: "Pending Review" },
  { key: "published", label: "Published" },
  { key: "suspended", label: "Suspended" },
  { key: "rejected", label: "Rejected" },
  { key: "archived", label: "Archived" },
  { key: "all", label: "All" },
] as const;

export default async function AdminBusinessesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "marketplace.moderate")) {
    return (
      <AccessDeniedPanel
        requiredPermission="marketplace.moderate"
        description="Moderating youth businesses requires the marketplace.moderate permission."
      />
    );
  }

  const activeStatus = getSearchParamValue(sp.status, "pending_review");
  const q = getSearchParamValue(sp.q).trim();
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  let query = supabase
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: false });

  if (activeStatus !== "all") {
    query = query.eq("status", activeStatus);
  }
  if (q) {
    const safeQ = q.replaceAll(",", " ");
    query = query.or(
      `name.ilike.%${safeQ}%,description.ilike.%${safeQ}%,service_area.ilike.%${safeQ}%`,
    );
  }

  const { data: businesses, error } = await query;

  const ownerIds = Array.from(
    new Set((businesses ?? []).map((b) => b.owner_id)),
  );
  const { data: owners } =
    ownerIds.length > 0
      ? await supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .in("id", ownerIds)
      : { data: [] };
  const ownerMap = new Map((owners ?? []).map((o) => [o.id, o]));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Youth Marketplace Businesses"
        description="Approve verified member businesses, feature standout local ventures, or suspend non-compliant listings with mandatory reasons."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Businesses" },
        ]}
        badges={
          <Badge variant="neutral">{businesses?.length ?? 0} businesses</Badge>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Business status filter"
          className="flex-wrap-balance flex gap-2"
        >
          {STATUS_TABS.map((tab) => (
            <Link
              key={tab.key}
              href={`/admin/businesses?status=${tab.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={buttonStyles({
                variant: activeStatus === tab.key ? "primary" : "outline",
                size: "sm",
              })}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <form
          method="GET"
          action="/admin/businesses"
          className="flex w-full gap-2 sm:w-auto"
        >
          <input type="hidden" name="status" value={activeStatus} />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search business name..."
            aria-label="Search businesses"
            className="sm:w-56"
          />
          <Button type="submit" variant="outline" size="sm">
            <Search className="size-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </form>
      </div>

      {!businesses || businesses.length === 0 ? (
        <EmptyState
          icon={<Store className="size-6" />}
          title="No businesses in this queue"
          description="No marketplace businesses match the selected filter."
        />
      ) : (
        <div className="space-y-4">
          {businesses.map((biz) => {
            const owner = ownerMap.get(biz.owner_id);
            return (
              <Card key={biz.id}>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="break-words">{biz.name}</CardTitle>
                      <StatusBadge status={biz.status} />
                      {biz.is_featured && (
                        <Badge variant="gold">
                          <Star className="size-3" aria-hidden="true" />
                          <span>Featured</span>
                        </Badge>
                      )}
                    </div>
                    <CardDescription>
                      {BUSINESS_CATEGORY_LABELS[biz.category] ?? biz.category} ·{" "}
                      {biz.service_area || "Trademore Estate"} · Owner:{" "}
                      <Link
                        href={`/admin/members/${biz.owner_id}`}
                        className="font-semibold text-forest hover:underline"
                      >
                        {owner?.full_name || "Member"}
                        {owner?.membership_number
                          ? ` (${owner.membership_number})`
                          : ""}
                      </Link>{" "}
                      · Created {formatDateTime(biz.created_at)}
                    </CardDescription>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {biz.status === "published" && (
                      <Link
                        href={`/marketplace/${biz.slug}`}
                        target="_blank"
                        className={buttonStyles({ variant: "outline", size: "sm" })}
                      >
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                        <span>View Live</span>
                      </Link>
                    )}

                    <form action={toggleFeatureBusinessAction}>
                      <input type="hidden" name="id" value={biz.id} />
                      <input
                        type="hidden"
                        name="next_featured"
                        value={biz.is_featured ? "false" : "true"}
                      />
                      <ActionSubmitButton variant="outline" size="sm">
                        {biz.is_featured ? "Unfeature" : "Feature"}
                      </ActionSubmitButton>
                    </form>

                    {biz.status !== "published" && (
                      <form action={moderateBusinessAction}>
                        <input type="hidden" name="id" value={biz.id} />
                        <input
                          type="hidden"
                          name="next_status"
                          value="published"
                        />
                        <ActionSubmitButton variant="primary" size="sm">
                          Approve &amp; Publish
                        </ActionSubmitButton>
                      </form>
                    )}

                    {biz.status !== "archived" && (
                      <form action={moderateBusinessAction}>
                        <input type="hidden" name="id" value={biz.id} />
                        <input type="hidden" name="next_status" value="archived" />
                        <ActionSubmitButton variant="outline" size="sm">
                          Archive
                        </ActionSubmitButton>
                      </form>
                    )}
                  </div>
                </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-sm text-ink break-words whitespace-pre-line">
                  {biz.description}
                </p>

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                  <span>Phone: {biz.public_phone || "—"}</span>
                  <span>WhatsApp: {biz.public_whatsapp || "—"}</span>
                  <span className="break-all">Email: {biz.public_email || "—"}</span>
                  <span>
                    Contact Consent: {biz.contact_consent_given ? "Yes" : "No"}
                  </span>
                </div>

                {biz.suspension_reason && (
                  <div className="rounded-xl border border-[#f5b8b8] bg-[#fef2f2] p-3 text-sm text-[#991b1b]">
                    <strong>Suspension / Rejection Reason:</strong>{" "}
                    {biz.suspension_reason}
                  </div>
                )}

                {(biz.status === "pending_review" ||
                  biz.status !== "suspended") && (
                  <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-2">
                    {biz.status === "pending_review" && (
                      <form
                        action={moderateBusinessAction}
                        className="flex flex-col gap-2 rounded-xl border border-[#f2d08a] bg-[#fffaf0] p-3.5"
                      >
                        <input type="hidden" name="id" value={biz.id} />
                        <input type="hidden" name="next_status" value="rejected" />
                        <FormField
                          id={`rej-biz-${biz.id}`}
                          label="Reject Submission (Mandatory Reason)"
                          required
                        >
                          <Input
                            name="reason"
                            required
                            placeholder="State what needs correction..."
                          />
                        </FormField>
                        <ActionSubmitButton
                          variant="secondary"
                          size="sm"
                          className="w-full sm:w-auto"
                        >
                          Reject Business
                        </ActionSubmitButton>
                      </form>
                    )}

                    {biz.status !== "suspended" && (
                      <form
                        action={moderateBusinessAction}
                        className="flex flex-col gap-2 rounded-xl border border-[#f5b8b8] bg-[#fff5f5] p-3.5"
                      >
                        <input type="hidden" name="id" value={biz.id} />
                        <input type="hidden" name="next_status" value="suspended" />
                        <FormField
                          id={`sus-biz-${biz.id}`}
                          label="Suspend Business (Mandatory Reason)"
                          required
                        >
                          <Input
                            name="reason"
                            required
                            placeholder="Policy or compliance reason..."
                          />
                        </FormField>
                        <ActionSubmitButton
                          variant="danger"
                          size="sm"
                          confirmMessage={`Suspend "${biz.name}" from the marketplace?`}
                          className="w-full sm:w-auto"
                        >
                          Suspend Business
                        </ActionSubmitButton>
                      </form>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
