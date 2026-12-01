import { HeartHandshake, Lock } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { formatDateTime } from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  FormField,
  Select,
  StatusBadge,
  Textarea,
  ToastBanner,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { addWelfareCaseNoteAction, updateWelfareCaseAction } from "./actions";

export default async function AdminWelfarePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  // STRICT CONFIDENTIALITY RULE: Never redirect away silently; render explicit 403 panel.
  if (!hasPermission(ctx.permissions, "welfare.manage")) {
    return (
      <AccessDeniedPanel
        title="403 Restricted Confidential Module"
        requiredPermission="welfare.manage"
        description="Access to confidential member welfare cases and private case officer notes is strictly restricted to authorized Welfare Officers."
        confidentialNotice="By TPYA privacy and confidentiality policy, Super Admin, President, and other executive roles do NOT hold welfare.manage and cannot view or modify welfare records."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  if (!isFeatureEnabled(ctx.featureFlags, "welfare_cases")) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Confidential Welfare Case Desk"
          description="Manage member welfare support cases with strict confidentiality and private officer notes."
          breadcrumbs={[
            { label: "Admin", href: "/admin/overview" },
            { label: "Welfare Cases" },
          ]}
          badges={<Badge variant="gold">Welfare Officer Restricted</Badge>}
        />
        <FeatureGateNotice
          title="Welfare Support Module is Currently Disabled"
          description="The welfare_cases feature flag is disabled in Governance Settings. Once TPYA leadership enables confidential welfare intake, your Welfare Officer case desk will activate here."
          phaseLabel="Phase 2 / 3 Governance Module"
          statusLabel="Flag Disabled (welfare_cases = false)"
        />
      </div>
    );
  }

  const supabase = await createClient();
  const [{ data: cases, error }, { data: notes }] = await Promise.all([
    supabase
      .from("welfare_cases")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("welfare_case_notes")
      .select("*")
      .order("created_at", { ascending: true }),
  ]);

  const reporterIds = Array.from(
    new Set((cases ?? []).map((c) => c.reporter_id).filter(Boolean)),
  );
  const { data: reporterProfiles } =
    reporterIds.length > 0
      ? await supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .in("id", reporterIds)
      : { data: [] };
  const reporterMap = new Map(
    (reporterProfiles ?? []).map((p) => [p.id, p]),
  );

  const notesByCase = new Map<string, NonNullable<typeof notes>>();
  for (const n of notes ?? []) {
    const list = notesByCase.get(n.case_id) ?? [];
    list.push(n);
    notesByCase.set(n.case_id, list);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Confidential Welfare Case Desk"
        description="Assign welfare officers, update case progress, and record confidential officer-only or member-visible notes."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Welfare Cases" },
        ]}
        badges={
          <>
            <Badge variant="gold">
              <Lock className="size-3" aria-hidden="true" />
              <span>Welfare Officer Only</span>
            </Badge>
            <Badge variant="neutral">{cases?.length ?? 0} cases</Badge>
          </>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <ToastBanner
        variant="warning"
        title="Confidentiality Reminder"
        message="Private officer notes (is_private_officer_note = true) are never visible to the reporting member or to Super Admin."
      />

      {!cases || cases.length === 0 ? (
        <EmptyState
          icon={<HeartHandshake className="size-6" />}
          title="No welfare cases submitted"
          description="Member welfare support requests will appear here when submitted."
        />
      ) : (
        <div className="space-y-4">
          {cases.map((wc) => {
            const caseNotes = notesByCase.get(wc.id) ?? [];
            return (
              <Card key={wc.id}>
                <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="forest">{wc.reference_number}</Badge>
                      <StatusBadge status={wc.status} />
                      <Badge
                        variant={
                          wc.urgency === "urgent" || wc.urgency === "high"
                            ? "danger"
                            : "neutral"
                        }
                      >
                        Urgency: {wc.urgency}
                      </Badge>
                    </div>
                    <CardTitle className="break-words">{wc.subject}</CardTitle>
                    <CardDescription>
                      Reporter:{" "}
                      {reporterMap.get(wc.reporter_id)?.full_name || "Member"}
                      {reporterMap.get(wc.reporter_id)?.membership_number
                        ? ` (${reporterMap.get(wc.reporter_id)?.membership_number})`
                        : ""}{" "}
                      · Opened {formatDateTime(wc.created_at)}
                      {wc.assigned_to
                        ? ` · Assigned to ${wc.assigned_to === ctx.user.id ? "You" : wc.assigned_to.slice(0, 8)}`
                        : " · Unassigned"}
                    </CardDescription>
                  </div>

                  <form
                    action={updateWelfareCaseAction}
                    className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center md:w-auto md:shrink-0"
                  >
                    <input type="hidden" name="case_id" value={wc.id} />
                    <Select
                      name="status"
                      aria-label={`Status for ${wc.reference_number}`}
                      defaultValue={wc.status}
                      className="sm:!w-36"
                      options={[
                        { value: "open", label: "Open" },
                        { value: "assigned", label: "Assigned" },
                        { value: "in_progress", label: "In Progress" },
                        { value: "resolved", label: "Resolved" },
                        { value: "closed", label: "Closed" },
                      ]}
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        name="assign_to_self"
                        defaultChecked={wc.assigned_to === ctx.user.id}
                        className="size-4 shrink-0 accent-forest"
                      />
                      <span>Assign to me</span>
                    </label>
                    <ActionSubmitButton
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto sm:shrink-0"
                    >
                      Save Case
                    </ActionSubmitButton>
                  </form>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="rounded-xl border border-border bg-canvas p-4 text-sm text-ink whitespace-pre-line">
                    {wc.summary}
                  </div>

                  {caseNotes.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Case Notes ({caseNotes.length})
                      </p>
                      {caseNotes.map((note) => (
                        <div
                          key={note.id}
                          className={[
                            "rounded-xl border p-3 text-sm",
                            note.is_private_officer_note
                              ? "border-[#f2d08a] bg-[#fef6e7]"
                              : "border-[#b7dfc2] bg-[#f4fbf6]",
                          ].join(" ")}
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                            <Badge
                              variant={
                                note.is_private_officer_note
                                  ? "warning"
                                  : "success"
                              }
                            >
                              {note.is_private_officer_note
                                ? "Private Officer Note"
                                : "Member-Visible Update"}
                            </Badge>
                            <span className="text-muted">
                              {formatDateTime(note.created_at)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-ink whitespace-pre-line">
                            {note.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    action={addWelfareCaseNoteAction}
                    className="space-y-3 border-t border-border pt-3"
                  >
                    <input type="hidden" name="case_id" value={wc.id} />
                    <FormField
                      id={`note-${wc.id}`}
                      label="Add Case Note"
                      required
                    >
                      <Textarea
                        name="note"
                        rows={2}
                        required
                        placeholder="Record case assessment, follow-up, or member guidance..."
                      />
                    </FormField>
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <label className="inline-flex items-start gap-2 text-sm font-medium text-ink">
                        <input
                          type="checkbox"
                          name="is_private_officer_note"
                          defaultChecked
                          className="mt-0.5 size-4 shrink-0 accent-forest"
                        />
                        <span>
                          Private officer-only note (hidden from member)
                        </span>
                      </label>
                      <ActionSubmitButton
                        variant="primary"
                        size="sm"
                        className="w-full sm:w-auto sm:shrink-0"
                      >
                        Post Note
                      </ActionSubmitButton>
                    </div>
                  </form>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
