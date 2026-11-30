import Link from "next/link";
import { CheckSquare, ClipboardList } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import {
  ACADEMIC_LEVEL_LABELS,
  GENDER_LABELS,
  formatDate,
  formatDateTime,
  getRealEmail,
} from "@/lib/format";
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
  Pagination,
  StatusBadge,
  Textarea,
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getPageNumber,
  getSearchParamValue,
} from "@/components/admin";
import {
  approveApplicationAction,
  markUnderReviewAction,
  rejectApplicationAction,
  requestClarificationAction,
} from "./actions";

const STATUS_TABS = [
  { key: "all", label: "All Records" },
  { key: "approved", label: "Auto-Approved / Active" },
  { key: "submitted", label: "Legacy Submitted" },
  { key: "under_review", label: "Under Review" },
  { key: "clarification_requested", label: "Clarification" },
  { key: "rejected", label: "Rejected" },
] as const;

const PAGE_SIZE = 15;

export default async function AdminApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "applications.review")) {
    return (
      <AccessDeniedPanel
        requiredPermission="applications.review"
        description="Viewing member registration snapshots and residency records is restricted to Membership Admins and authorized executives."
      />
    );
  }

  const activeStatus = getSearchParamValue(sp.status, "all");
  const currentPage = getPageNumber(sp.page);
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  let query = supabase
    .from("membership_applications")
    .select("*", { count: "exact" })
    .order("submitted_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (activeStatus !== "all") {
    query = query.eq("status", activeStatus);
  }

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data: applications, count, error } = await query.range(from, to);

  const userIds = Array.from(
    new Set((applications ?? []).map((app) => app.user_id)),
  );

  const [{ data: profiles }, { data: privateDetails }] =
    userIds.length > 0
      ? await Promise.all([
          supabase.from("member_profiles").select("*").in("id", userIds),
          supabase
            .from("member_private_details")
            .select("*")
            .in("user_id", userIds),
        ])
      : [{ data: [] }, { data: [] }];

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const privateMap = new Map((privateDetails ?? []).map((d) => [d.user_id, d]));

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Member Registrations Log"
        description="New members are activated automatically upon registration with an instant TPYA ID and QR card. Use this log to inspect submitted registration snapshots or resolve any legacy pending records."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Registrations Log" },
        ]}
        badges={
          <>
            <Badge variant="forest" className="bg-[#93D35C]/20 text-white">
              Auto-Activation Enabled
            </Badge>
            <Badge variant="neutral" className="bg-white/10 text-white">
              {count ?? 0} matching records
            </Badge>
          </>
        }
        actions={
          <Link
            href="/admin/members"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Open Member Registry
          </Link>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <nav
        aria-label="Application status filter"
        className="flex-wrap-balance flex gap-2"
      >
        {STATUS_TABS.map((tab) => {
          const active = activeStatus === tab.key;
          return (
            <Link
              key={tab.key}
              href={`/admin/applications?status=${tab.key}`}
              className={buttonStyles({
                variant: active ? "primary" : "outline",
                size: "sm",
              })}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {!applications || applications.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" />}
          title="No applications in this queue"
          description={`There are currently no membership applications matching "${activeStatus.replaceAll("_", " ")}".`}
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const profile = profileMap.get(app.user_id);
            const priv = privateMap.get(app.user_id);
            const snapshot =
              app.submitted_snapshot &&
              typeof app.submitted_snapshot === "object" &&
              !Array.isArray(app.submitted_snapshot)
                ? (app.submitted_snapshot as Record<string, unknown>)
                : {};
            const fullName =
              profile?.full_name?.trim() ||
              (typeof snapshot.full_name === "string" ? snapshot.full_name : "") ||
              "Unnamed Applicant";
            const street =
              priv?.street_name ||
              (typeof snapshot.street_name === "string"
                ? snapshot.street_name
                : "Not provided");
            const houseNo =
              priv?.house_number ||
              (typeof snapshot.house_number === "string"
                ? snapshot.house_number
                : "Not provided");
            const residency =
              priv?.residency_status ||
              (typeof snapshot.residency_status === "string"
                ? snapshot.residency_status
                : "Not specified");
            const phone =
              priv?.phone ||
              (typeof snapshot.phone === "string" ? snapshot.phone : "Not provided");
            const dob =
              priv?.date_of_birth ||
              (typeof snapshot.date_of_birth === "string"
                ? snapshot.date_of_birth
                : null);

            const realEmail = getRealEmail(priv?.email);
            const username =
              profile?.username ||
              (typeof snapshot.username === "string" ? snapshot.username : "");
            const genderKey =
              profile?.gender ||
              (typeof snapshot.gender === "string" ? snapshot.gender : "");
            const academicKey =
              profile?.academic_level ||
              (typeof snapshot.academic_level === "string"
                ? snapshot.academic_level
                : "");

            return (
              <Card key={app.id}>
                <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-soft text-sm font-bold text-forest-dark">
                      {profile?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile.avatar_url}
                          alt={fullName}
                          className="size-full object-cover"
                        />
                      ) : (
                        fullName.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="break-words">
                          <Link
                            href={`/admin/members/${app.user_id}`}
                            className="hover:text-forest hover:underline"
                          >
                            {fullName}
                          </Link>
                        </CardTitle>
                        {username && (
                          <Badge variant="neutral">@{username}</Badge>
                        )}
                        <StatusBadge status={app.status} />
                        {profile?.membership_number && (
                          <Badge variant="forest">
                            {profile.membership_number}
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="break-all">
                        Submitted:{" "}
                        {formatDateTime(app.submitted_at || app.created_at)}
                        {realEmail ? ` · ${realEmail}` : " · No email"}
                      </CardDescription>
                    </div>
                  </div>
                  {app.status === "submitted" && (
                    <form action={markUnderReviewAction} className="shrink-0">
                      <input type="hidden" name="application_id" value={app.id} />
                      <ActionSubmitButton
                        variant="secondary"
                        size="sm"
                        pendingLabel="Updating..."
                        className="w-full sm:w-auto"
                      >
                        Mark Under Review
                      </ActionSubmitButton>
                    </form>
                  )}
                </CardHeader>

                <CardContent className="space-y-5">
                  <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Estate Address
                      </dt>
                      <dd className="mt-0.5 break-words font-medium text-ink">
                        House {houseNo}, {street}
                        {priv?.estate_zone ? ` (${priv.estate_zone})` : ""}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Residency Status
                      </dt>
                      <dd className="mt-0.5 break-words font-medium text-ink">
                        {String(residency).replaceAll("_", " ")}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Phone, WhatsApp &amp; DOB
                      </dt>
                      <dd className="mt-0.5 break-words font-medium text-ink">
                        {phone}
                        {priv?.whatsapp_number &&
                        priv.whatsapp_number !== phone
                          ? ` · WA: ${priv.whatsapp_number}`
                          : ""}
                        {dob ? ` · DOB ${formatDate(dob)}` : ""}
                        {genderKey
                          ? ` · ${GENDER_LABELS[genderKey] ?? genderKey}`
                          : ""}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Occupation / Industry
                      </dt>
                      <dd className="mt-0.5 break-words font-medium text-ink">
                        {profile?.occupation || "Unspecified"}
                        {profile?.industry ? ` (${profile.industry})` : ""}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Academics &amp; Employment
                      </dt>
                      <dd className="mt-0.5 break-words text-ink">
                        {academicKey
                          ? ACADEMIC_LEVEL_LABELS[academicKey] ?? academicKey
                          : "—"}
                        {profile?.employment_status
                          ? ` · ${profile.employment_status.replaceAll("_", " ")}`
                          : ""}
                        {profile?.education_qualification
                          ? ` · ${profile.education_qualification}`
                          : ""}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Emergency &amp; State
                      </dt>
                      <dd className="mt-0.5 break-words text-ink">
                        {priv?.emergency_contact_name ||
                        priv?.emergency_contact_phone
                          ? `${priv?.emergency_contact_name ?? ""} ${priv?.emergency_contact_phone ?? ""}`.trim()
                          : "No emergency contact"}
                        {profile?.state_of_origin
                          ? ` · ${profile.state_of_origin}`
                          : ""}
                      </dd>
                    </div>
                    <div className="min-w-0 sm:col-span-2">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Bio &amp; Interests
                      </dt>
                      <dd className="mt-0.5 break-words text-ink">
                        {profile?.bio || "No bio provided."}
                        {profile?.interests && profile.interests.length > 0
                          ? ` · Interests: ${profile.interests.join(", ")}`
                          : ""}
                      </dd>
                    </div>
                  </dl>

                  {app.clarification_request_note && (
                    <div className="rounded-xl border border-[#f2d08a] bg-[#fef6e7] p-3.5 text-sm text-[#6d4e0e]">
                      <p className="font-semibold">Latest Clarification Note:</p>
                      <p className="mt-0.5">{app.clarification_request_note}</p>
                    </div>
                  )}

                  {app.rejection_reason && (
                    <div className="rounded-xl border border-[#f5b8b8] bg-[#fef2f2] p-3.5 text-sm text-[#991b1b]">
                      <p className="font-semibold">Rejection Reason:</p>
                      <p className="mt-0.5">{app.rejection_reason}</p>
                    </div>
                  )}

                  {app.status !== "approved" && (
                    <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 lg:grid-cols-3">
                      {/* Approve */}
                      <form
                        action={approveApplicationAction}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#b7dfc2] bg-[#f4fbf6] p-4"
                      >
                        <input type="hidden" name="application_id" value={app.id} />
                        <FormField
                          id={`approve-notes-${app.id}`}
                          label="Approval Notes (Optional)"
                        >
                          <Input
                            name="notes"
                            placeholder="e.g. Residency verified via street check"
                          />
                        </FormField>
                        <ActionSubmitButton
                          variant="primary"
                          fullWidth
                          pendingLabel="Approving..."
                        >
                          <CheckSquare className="size-4" aria-hidden="true" />
                          <span>Approve &amp; Issue TPYA ID</span>
                        </ActionSubmitButton>
                      </form>

                      {/* Request Clarification */}
                      <form
                        action={requestClarificationAction}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#f2d08a] bg-[#fffaf0] p-4"
                      >
                        <input type="hidden" name="application_id" value={app.id} />
                        <FormField
                          id={`clarify-note-${app.id}`}
                          label="Clarification Request Note"
                          required
                        >
                          <Textarea
                            name="note"
                            rows={2}
                            required
                            placeholder="Specify what residency or profile detail needs confirmation..."
                          />
                        </FormField>
                        <ActionSubmitButton
                          variant="secondary"
                          fullWidth
                          pendingLabel="Sending..."
                        >
                          Request Clarification
                        </ActionSubmitButton>
                      </form>

                      {/* Reject */}
                      <form
                        action={rejectApplicationAction}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#f5b8b8] bg-[#fff5f5] p-4"
                      >
                        <input type="hidden" name="application_id" value={app.id} />
                        <FormField
                          id={`reject-reason-${app.id}`}
                          label="Rejection Reason"
                          required
                        >
                          <Textarea
                            name="reason"
                            rows={2}
                            required
                            placeholder="State clear reason (e.g. outside residency eligibility)..."
                          />
                        </FormField>
                        <ActionSubmitButton
                          variant="danger"
                          fullWidth
                          pendingLabel="Rejecting..."
                        >
                          Reject Application
                        </ActionSubmitButton>
                      </form>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        basePath="/admin/applications"
        searchParams={sp}
      />
    </div>
  );
}
