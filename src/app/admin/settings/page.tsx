import Link from "next/link";
import { MapPin, Settings } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/format";
import {
  Badge,
  buttonStyles,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Textarea,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  createSkillAction,
  deleteSkillAction,
  updateGovernanceSettingsAction,
} from "./actions";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp, settings] = await Promise.all([
    requireAnyOfficer(),
    searchParams,
    getSiteSettings(),
  ]);

  if (!hasPermission(ctx.permissions, "settings.manage")) {
    return (
      <AccessDeniedPanel
        requiredPermission="settings.manage"
        description="Modifying platform feature flags, official contacts, and governance rules requires settings.manage."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const canViewAudit = hasPermission(ctx.permissions, "audit.view");
  const supabase = await createClient();
  const [{ data: decisionLogs }, { data: skills }, { data: streets }] =
    await Promise.all([
      canViewAudit
        ? supabase
            .from("audit_logs")
            .select("id, action, summary, created_at")
            .eq("entity_type", "site_settings")
            .order("created_at", { ascending: false })
            .limit(10)
        : Promise.resolve({ data: [] }),
      supabase
        .from("skills")
        .select("id, name, category")
        .order("category")
        .order("name"),
      supabase
        .from("estate_streets")
        .select("id, name, is_active")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
    ]);

  const flags = settings.feature_flags;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Governance Configuration & Decision Log"
        description="Manage platform modules, official secretariat contacts, eligibility parameters, and public transparency settings."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Settings" },
        ]}
        badges={
          <>
            {settings.official_contacts.confirmed && (
              <Badge variant="success">Contacts Verified</Badge>
            )}
            {settings.governance_rules.confirmed && (
              <Badge variant="success">Rules Confirmed</Badge>
            )}
          </>
        }
        successMessage={successMessage}
        errorMessage={errorMessage}
      />

      <form action={updateGovernanceSettingsAction} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="size-5 shrink-0 text-forest" aria-hidden="true" />
              <span>Platform Module Controls</span>
            </CardTitle>
            <CardDescription>
              Enable or manage community governance modules across both Member and Admin portals.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                name: "flag_committees",
                label: "Committees & Directory",
                checked: flags.committees,
              },
              {
                name: "flag_projects",
                label: "Community Projects Tracker",
                checked: flags.projects,
              },
              {
                name: "flag_documents",
                label: "Governance Documents Repository",
                checked: flags.documents,
              },
              {
                name: "flag_welfare_cases",
                label: "Confidential Welfare Cases",
                checked: flags.welfare_cases,
              },
              {
                name: "flag_dues_and_finance",
                label: "Dues & Append-Only Finance",
                checked: flags.dues_and_finance,
              },
              {
                name: "flag_polls",
                label: "Consultative Community Polls",
                checked: flags.polls,
              },
            ].map((item) => (
              <label
                key={item.name}
                className="flex items-start gap-3 rounded-xl border border-border bg-canvas px-4 py-3 text-sm font-medium text-ink"
              >
                <input
                  type="checkbox"
                  name={item.name}
                  defaultChecked={item.checked}
                  className="mt-0.5 size-4 shrink-0 accent-forest"
                />
                <span className="min-w-0 break-words">{item.label}</span>
              </label>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Public Transparency</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex items-start gap-3 rounded-xl border border-border bg-canvas px-4 py-3 text-sm font-medium text-ink">
              <input
                type="checkbox"
                name="show_verified_impact_stats"
                defaultChecked={settings.show_verified_impact_stats}
                className="mt-0.5 size-4 shrink-0 accent-forest"
              />
              <span className="min-w-0 break-words">Show verified impact statistics publicly</span>
            </label>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Official Secretariat Contacts</CardTitle>
              <CardDescription>
                Configure official secretariat contact details displayed across the platform.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField id="set-email" label="Official Email">
                <Input
                  name="contact_email"
                  type="email"
                  defaultValue={settings.official_contacts.email ?? ""}
                  placeholder="secretariat@tpya.org"
                />
              </FormField>
              <FormField id="set-phone" label="Official Phone / Secretariat Line">
                <Input
                  name="contact_phone"
                  defaultValue={settings.official_contacts.phone ?? ""}
                  placeholder="+234 800 000 0000"
                />
              </FormField>
              <FormField id="set-addr" label="Secretariat Address">
                <Textarea
                  name="office_address"
                  rows={2}
                  defaultValue={settings.official_contacts.office_address ?? ""}
                />
              </FormField>
              <label className="flex items-start gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  name="contacts_confirmed"
                  defaultChecked={settings.official_contacts.confirmed}
                  className="mt-0.5 size-4 shrink-0 accent-forest"
                />
                <span>Official contacts confirmed by TPYA Executive</span>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Governance Eligibility Rules</CardTitle>
              <CardDescription>
                Youth membership eligibility and annual dues parameters.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField id="set-min-age" label="Minimum Age" required>
                  <Input
                    name="min_age"
                    type="number"
                    min={13}
                    max={40}
                    required
                    defaultValue={settings.governance_rules.min_age}
                  />
                </FormField>
                <FormField id="set-max-age" label="Maximum Age" required>
                  <Input
                    name="max_age"
                    type="number"
                    min={18}
                    max={60}
                    required
                    defaultValue={settings.governance_rules.max_age}
                  />
                </FormField>
              </div>
              <FormField id="set-dues" label="Annual Dues (NGN, Optional)">
                <Input
                  name="annual_dues_ngn"
                  type="number"
                  min={0}
                  step="1"
                  defaultValue={settings.governance_rules.annual_dues_ngn ?? ""}
                  placeholder="Leave blank if not yet adopted"
                />
              </FormField>
              <label className="flex items-start gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  name="residency_required"
                  defaultChecked={settings.governance_rules.residency_required}
                  className="mt-0.5 size-4 shrink-0 accent-forest"
                />
                <span>Trademore Estate residency required</span>
              </label>
              <label className="flex items-start gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  name="rules_confirmed"
                  defaultChecked={settings.governance_rules.confirmed}
                  className="mt-0.5 size-4 shrink-0 accent-forest"
                />
                <span>Governance rules formally adopted</span>
              </label>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Save &amp; Record Decision Note</CardTitle>
            <CardDescription>
              Every configuration update writes a permanent entry to the governance decision log.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField id="set-note" label="Governance Decision Log Note" required>
              <Input
                name="decision_note"
                required
                placeholder="e.g. EXCO resolution 2026-03: Enabled committees module for pilot testing"
              />
            </FormField>
            <ActionSubmitButton pendingLabel="Saving settings..." className="w-full sm:w-auto">
              Save Governance Settings
            </ActionSubmitButton>
          </CardContent>
        </Card>
      </form>

      {/* Estate Streets Quick Management Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MapPin
                  className="size-5 shrink-0 text-forest"
                  aria-hidden="true"
                />
                <span>Estate Streets ({streets?.length ?? 0})</span>
              </CardTitle>
              <CardDescription>
                Manage the seeded Trademore Estate street dropdown list used
                during registration and profile editing.
              </CardDescription>
            </div>
            <Link
              href="/admin/streets"
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Manage Streets
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {!streets || streets.length === 0 ? (
            <EmptyState
              title="No streets configured"
              description="Add Trademore Estate streets in the Estate Streets manager."
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {streets.map((street) => (
                <Badge
                  key={street.id}
                  variant={street.is_active ? "success" : "neutral"}
                >
                  {street.name}
                  {!street.is_active ? " (Hidden)" : ""}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Skills Taxonomy Management */}
      <Card>
        <CardHeader>
          <CardTitle>Youth Skills Taxonomy ({skills?.length ?? 0})</CardTitle>
          <CardDescription>
            Manage the list of estate-relevant skills displayed during member
            registration, profile editing, and youth analytics.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            action={createSkillAction}
            className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas p-4 sm:grid-cols-3 sm:items-end"
          >
            <FormField id="skill-name" label="Skill Name" required>
              <Input
                name="name"
                required
                placeholder="e.g. Solar Installation"
              />
            </FormField>
            <FormField id="skill-category" label="Category" required>
              <Input
                name="category"
                required
                placeholder="e.g. Trades & Vocational"
              />
            </FormField>
            <ActionSubmitButton variant="secondary" pendingLabel="Adding...">
              Add Skill
            </ActionSubmitButton>
          </form>

          {!skills || skills.length === 0 ? (
            <EmptyState
              title="No skills configured"
              description="Add estate-relevant youth skills above."
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="inline-flex items-center gap-2 rounded-full border border-[#DCE7D8] bg-[#F1F8E7] py-1 pr-1.5 pl-3 text-xs font-medium text-[#1C4425]"
                >
                  <span>
                    <strong>{skill.name}</strong> ·{" "}
                    <span className="text-muted">{skill.category}</span>
                  </span>
                  <form action={deleteSkillAction}>
                    <input type="hidden" name="id" value={skill.id} />
                    <ActionSubmitButton
                      variant="ghost"
                      size="sm"
                      confirmMessage={`Remove skill "${skill.name}" from the taxonomy?`}
                      className="h-6 min-h-0 rounded-full px-2 text-[11px] text-[#991b1b] hover:bg-[#fef2f2]"
                    >
                      &times;
                    </ActionSubmitButton>
                  </form>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {canViewAudit && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Settings Decision Log</CardTitle>
          </CardHeader>
          <CardContent>
            {!decisionLogs || decisionLogs.length === 0 ? (
              <EmptyState
                title="No governance setting changes logged yet"
                description="Configuration updates will appear here automatically."
              />
            ) : (
              <ul className="space-y-2">
                {decisionLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-col gap-1 rounded-xl border border-border bg-canvas px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="min-w-0 break-words font-medium text-ink">{log.summary}</span>
                    <span className="shrink-0 text-xs text-muted whitespace-nowrap">
                      {formatDateTime(log.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
