import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  ExternalLink,
  History,
  RefreshCw,
  ShieldCheck,
  Store,
  User,
} from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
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
  Select,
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
  reissueMemberCardAction,
  updateMemberDirectoryAction,
  updateMemberStatusAction,
} from "../actions";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminMemberDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, { id }, sp] = await Promise.all([
    requireAnyOfficer(),
    params,
    searchParams,
  ]);

  if (!hasPermission(ctx.permissions, "members.read")) {
    return (
      <AccessDeniedPanel
        requiredPermission="members.read"
        description="Viewing full member records requires the members.read permission."
      />
    );
  }

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const canViewPrivate = hasPermission(ctx.permissions, "members.view_private");
  const canManageStatus = hasPermission(ctx.permissions, "members.manage_status");
  const canManageDirectory = hasAnyPermission(ctx.permissions, [
    "members.manage_status",
    "directory.manage",
  ]);
  const canViewRoles = hasPermission(ctx.permissions, "roles.manage");

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();

  const [
    { data: profile },
    { data: priv },
    { data: cards },
    { data: history },
    { data: memberSkills },
    { data: businesses },
    { data: roleAssignments },
  ] = await Promise.all([
    supabase.from("member_profiles").select("*").eq("id", id).maybeSingle(),
    canViewPrivate
      ? supabase
          .from("member_private_details")
          .select("*")
          .eq("user_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("membership_cards")
      .select("*")
      .eq("user_id", id)
      .order("issued_at", { ascending: false }),
    supabase
      .from("membership_status_history")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(25),
    supabase.from("member_skills").select("skill_id").eq("user_id", id),
    supabase
      .from("businesses")
      .select("id, name, slug, category, status, created_at")
      .eq("owner_id", id)
      .order("created_at", { ascending: false }),
    canViewRoles
      ? supabase
          .from("role_assignments")
          .select("id, role_id, scope_type, starts_at, ends_at, revoked_at")
          .eq("user_id", id)
          .order("starts_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  if (!profile) {
    notFound();
  }

  const skillIds = (memberSkills ?? []).map((s) => s.skill_id);
  const roleIds = Array.from(
    new Set((roleAssignments ?? []).map((r) => r.role_id)),
  );

  const [{ data: skills }, { data: roles }] = await Promise.all([
    skillIds.length > 0
      ? supabase.from("skills").select("id, name, category").in("id", skillIds)
      : Promise.resolve({ data: [] }),
    roleIds.length > 0
      ? supabase.from("roles").select("id, name, slug").in("id", roleIds)
      : Promise.resolve({ data: [] }),
  ]);

  const roleMap = new Map((roles ?? []).map((r) => [r.id, r]));
  const realEmail = getRealEmail(priv?.email);
  const activeCard = (cards ?? []).find((c) => c.status === "active");
  const fullName = profile.full_name?.trim() || "Unnamed Member";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={fullName}
        description={`Member profile record · Joined ${formatDate(profile.created_at)}`}
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Members", href: "/admin/members" },
          { label: fullName },
        ]}
        badges={
          <>
            <StatusBadge status={profile.membership_status} />
            {profile.membership_number && (
              <Badge
                variant="gold"
                className="bg-white/15 font-mono text-white"
              >
                {profile.membership_number}
              </Badge>
            )}
            {profile.username && (
              <Badge variant="neutral" className="bg-white/10 text-white">
                @{profile.username}
              </Badge>
            )}
            <Badge variant="neutral" className="bg-white/10 text-white">
              {profile.directory_opt_in ? "Directory Listed" : "Directory Hidden"}
            </Badge>
          </>
        }
        actions={
          <Link
            href="/admin/members"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Members</span>
          </Link>
        }
        successMessage={successMessage}
        errorMessage={errorMessage}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Profile Details */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7] text-lg font-bold text-[#1C4425]">
              {profile.avatar_url ? (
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
              <CardTitle className="flex items-center gap-2">
                <User className="size-4 text-forest" aria-hidden="true" />
                <span>Public Profile &amp; Youth Attributes</span>
              </CardTitle>
              <CardDescription>
                Occupation, academic profile, skills, and community interests.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-canvas p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Occupation &amp; Industry
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {profile.occupation || "Not specified"}
                  {profile.industry ? ` · ${profile.industry}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Employment Status
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {profile.employment_status
                    ? profile.employment_status.replaceAll("_", " ")
                    : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Academic Level &amp; Qualification
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {profile.academic_level
                    ? ACADEMIC_LEVEL_LABELS[profile.academic_level] ??
                      profile.academic_level
                    : "Not specified"}
                  {profile.education_qualification
                    ? ` · ${profile.education_qualification}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Gender &amp; State of Origin
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {profile.gender
                    ? GENDER_LABELS[profile.gender] ?? profile.gender
                    : "Not specified"}
                  {profile.state_of_origin
                    ? ` · ${profile.state_of_origin}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Business Ownership
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {profile.owns_business ? "Owns / runs a business" : "No"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Social / Portfolio Link
                </dt>
                <dd className="mt-1 break-all font-medium text-ink">
                  {profile.social_link ? (
                    <a
                      href={profile.social_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-forest underline"
                    >
                      <span>{profile.social_link}</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Bio
                </dt>
                <dd className="mt-1 whitespace-pre-wrap text-ink">
                  {profile.bio || "No bio provided."}
                </dd>
              </div>
            </dl>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Skills ({skills?.length ?? 0})
              </p>
              {skills && skills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <Badge key={skill.id} variant="forest">
                      {skill.name}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">No skills selected.</p>
              )}
            </div>

            {profile.interests && profile.interests.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Interests
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.interests.map((interest) => (
                    <Badge key={interest} variant="neutral">
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {profile.committee_interests &&
              profile.committee_interests.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Committee Interests
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.committee_interests.map((c) => (
                      <Badge key={c} variant="gold">
                        {c}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
          </CardContent>
        </Card>

        {/* Status & Directory Controls */}
        <div className="space-y-6">
          {canManageStatus && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="size-4 text-forest" aria-hidden="true" />
                  <span>Membership Status Control</span>
                </CardTitle>
                <CardDescription>
                  Status changes are logged to the immutable audit trail and
                  notify the member.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form action={updateMemberStatusAction} className="space-y-3">
                  <input type="hidden" name="user_id" value={profile.id} />
                  <input
                    type="hidden"
                    name="return_to"
                    value={`/admin/members/${profile.id}`}
                  />
                  <FormField id="detail-status" label="New Status" required>
                    <Select
                      name="new_status"
                      defaultValue={profile.membership_status}
                      options={[
                        { value: "verified", label: "Verified / Active" },
                        { value: "suspended", label: "Suspended" },
                        { value: "inactive", label: "Inactive" },
                      ]}
                    />
                  </FormField>
                  <FormField
                    id="detail-reason"
                    label="Mandatory Audit Reason"
                    required
                  >
                    <Input
                      name="reason"
                      required
                      placeholder="Explain reason for status change..."
                    />
                  </FormField>
                  <ActionSubmitButton
                    fullWidth
                    pendingLabel="Updating..."
                    confirmMessage={`Confirm updating membership status for ${fullName}?`}
                  >
                    Save Status Change
                  </ActionSubmitButton>
                </form>
              </CardContent>
            </Card>
          )}

          {canManageDirectory && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Directory &amp; Profile Settings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form action={updateMemberDirectoryAction} className="space-y-3">
                  <input type="hidden" name="user_id" value={profile.id} />
                  <input
                    type="hidden"
                    name="return_to"
                    value={`/admin/members/${profile.id}`}
                  />
                  <FormField id="detail-occ" label="Occupation">
                    <Input
                      name="occupation"
                      defaultValue={profile.occupation ?? ""}
                    />
                  </FormField>
                  <FormField id="detail-ind" label="Industry">
                    <Input
                      name="industry"
                      defaultValue={profile.industry ?? ""}
                    />
                  </FormField>
                  <label className="flex items-start gap-2.5 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      name="directory_opt_in"
                      defaultChecked={profile.directory_opt_in}
                      className="mt-0.5 size-4 shrink-0 accent-forest"
                    />
                    <span>List in Verified Member Directory</span>
                  </label>
                  <ActionSubmitButton
                    variant="secondary"
                    fullWidth
                    pendingLabel="Saving..."
                  >
                    Update Directory Settings
                  </ActionSubmitButton>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Private Details (NDPA Gated) */}
      {canViewPrivate && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              NDPA Private Contact &amp; Residency Details
            </CardTitle>
            <CardDescription>
              Restricted to officers with <code>members.view_private</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-canvas p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Phone &amp; WhatsApp
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {priv?.phone || "No phone"}
                  {priv?.whatsapp_number && priv.whatsapp_number !== priv.phone
                    ? ` · WA: ${priv.whatsapp_number}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Email Address
                </dt>
                <dd className="mt-1 break-all font-medium text-ink">
                  {realEmail || "Not provided (phone-only account)"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Estate Address
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {priv?.street_name
                    ? `House ${priv.house_number ?? "?"}, ${priv.street_name}${priv.estate_zone ? ` (${priv.estate_zone})` : ""}`
                    : "Not entered"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Residency &amp; DOB
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {priv?.residency_status?.replaceAll("_", " ") || "—"}
                  {priv?.date_of_birth
                    ? ` · DOB ${formatDate(priv.date_of_birth)}`
                    : ""}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Emergency Contact
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {priv?.emergency_contact_name || priv?.emergency_contact_phone
                    ? `${priv?.emergency_contact_name ?? ""} · ${priv?.emergency_contact_phone ?? ""}`.trim()
                    : "Not provided"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  NDPA Consent Record
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {priv?.ndpa_consent_at
                    ? `Consented ${formatDateTime(priv.ndpa_consent_at)} (${priv.ndpa_consent_version ?? "v1"})`
                    : "No timestamp recorded"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}

      {/* Digital Membership Cards & Reissue */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="size-4 text-forest" aria-hidden="true" />
              <span>Digital Membership Cards ({cards?.length ?? 0})</span>
            </CardTitle>
            <CardDescription>
              Active and revoked QR verification tokens issued for this member.
            </CardDescription>
          </div>
          {activeCard && (
            <Link
              href={`/verify/${activeCard.verification_token}`}
              target="_blank"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              <span>Open Live Verification Page</span>
            </Link>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {!cards || cards.length === 0 ? (
            <EmptyState
              title="No cards issued yet"
              description="Active verified members receive a QR-verifiable Digital Membership Card automatically."
            />
          ) : (
            <ul className="space-y-2.5">
              {cards.map((card) => (
                <li
                  key={card.id}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-canvas p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-ink">
                        {card.membership_number}
                      </span>
                      <StatusBadge status={card.status} />
                    </div>
                    <p className="text-xs text-muted">
                      Issued {formatDateTime(card.issued_at)}
                      {card.revoked_at
                        ? ` · Revoked ${formatDateTime(card.revoked_at)} (${card.revoked_reason ?? "Revoked"})`
                        : ""}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-muted">
                    Token: {card.verification_token.slice(0, 12)}…
                  </span>
                </li>
              ))}
            </ul>
          )}

          {canManageStatus && profile.membership_status === "verified" && (
            <form
              action={reissueMemberCardAction}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/60 p-4 sm:grid-cols-3 sm:items-end"
            >
              <input type="hidden" name="user_id" value={profile.id} />
              <input
                type="hidden"
                name="return_to"
                value={`/admin/members/${profile.id}`}
              />
              <FormField
                id="reissue-reason"
                label="Reissue QR Card Reason"
                required
                className="sm:col-span-2"
              >
                <Input
                  name="reason"
                  required
                  placeholder="e.g. Lost phone or suspected QR compromise"
                />
              </FormField>
              <ActionSubmitButton
                variant="secondary"
                pendingLabel="Reissuing..."
                confirmMessage="Revoke the member's current QR token and issue a fresh Digital Membership Card?"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                <span>Reissue QR Card</span>
              </ActionSubmitButton>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Roles & Owned Businesses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {canViewRoles && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Role Assignments</CardTitle>
            </CardHeader>
            <CardContent>
              {!roleAssignments || roleAssignments.length === 0 ? (
                <p className="text-sm text-muted">No role assignments found.</p>
              ) : (
                <ul className="space-y-2">
                  {roleAssignments.map((ra) => {
                    const role = roleMap.get(ra.role_id);
                    return (
                      <li
                        key={ra.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            {role?.name ?? "Role"}
                          </p>
                          <p className="text-xs text-muted">
                            Scope: {ra.scope_type} · Started{" "}
                            {formatDate(ra.starts_at)}
                          </p>
                        </div>
                        <Badge variant={ra.revoked_at ? "neutral" : "forest"}>
                          {ra.revoked_at ? "Revoked" : "Active"}
                        </Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Store className="size-4 text-forest" aria-hidden="true" />
              <span>Owned Businesses ({businesses?.length ?? 0})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!businesses || businesses.length === 0 ? (
              <p className="text-sm text-muted">
                This member has not registered a marketplace business.
              </p>
            ) : (
              <ul className="space-y-2">
                {businesses.map((biz) => (
                  <li
                    key={biz.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">{biz.name}</p>
                      <p className="text-xs text-muted">{biz.category}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={biz.status} />
                      {biz.status === "published" && (
                        <Link
                          href={`/marketplace/${biz.slug}`}
                          target="_blank"
                          className="text-xs font-semibold text-forest hover:underline"
                        >
                          View
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Status History Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="size-4 text-forest" aria-hidden="true" />
            <span>Membership Status History</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!history || history.length === 0 ? (
            <EmptyState
              title="No status transitions logged"
              description="Automatic activations and officer status updates appear chronologically here."
            />
          ) : (
            <ol className="space-y-2.5">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1.5 rounded-xl border border-border bg-canvas p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.from_status && (
                        <>
                          <StatusBadge status={item.from_status} />
                          <span className="text-xs text-muted">&rarr;</span>
                        </>
                      )}
                      <StatusBadge status={item.to_status} />
                    </div>
                    {item.reason && (
                      <p className="text-xs text-ink">{item.reason}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted">
                    {formatDateTime(item.created_at)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
