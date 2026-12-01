import { Bell, ShieldCheck } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { isPushConfigured } from "@/lib/push";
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
  Select,
  Textarea,
  ToastBanner,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { sendTargetedNotificationAction } from "./actions";

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "notifications.send")) {
    return (
      <AccessDeniedPanel
        requiredPermission="notifications.send"
        description="Dispatching targeted in-app and Web Push notifications requires notifications.send."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;
  const canViewAudit = hasPermission(ctx.permissions, "audit.view");
  const vapidConfigured = isPushConfigured();

  const supabase = await createClient();
  const [{ data: roles }, { data: members }, { data: pushStatsRaw }, { data: recentBroadcasts }] =
    await Promise.all([
      supabase.from("roles").select("id, name, slug").order("name"),
      hasPermission(ctx.permissions, "members.read")
        ? supabase
            .from("member_profiles")
            .select("id, full_name, membership_number")
            .order("full_name")
            .limit(400)
        : Promise.resolve({ data: [] }),
      supabase.rpc("get_admin_push_stats"),
      canViewAudit
        ? supabase
            .from("audit_logs")
            .select("id, summary, metadata, created_at")
            .eq("entity_type", "notification")
            .order("created_at", { ascending: false })
            .limit(15)
        : Promise.resolve({ data: [] }),
    ]);

  const pushStats = (pushStatsRaw ?? {}) as {
    total_subscriptions?: number;
    active_subscriptions?: number;
    active_member_devices?: number;
    active_guest_devices?: number;
    inactive_subscriptions?: number;
    errored_subscriptions?: number;
    unique_member_subscribers?: number;
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Targeted Notifications & Push Broadcasts"
        description="Send in-app and Web Push alerts to subscribed devices, active members, role holders, or individual members, and monitor push delivery readiness."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Broadcasts & Push" },
        ]}
        badges={
          <>
            <Badge
              variant={vapidConfigured ? "forest" : "warning"}
              className={
                vapidConfigured
                  ? "bg-[#93D35C]/20 text-white"
                  : "bg-[#FEB835]/20 text-white"
              }
            >
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>
                {vapidConfigured
                  ? "Web Push (VAPID) Active"
                  : "VAPID Keys Not Configured"}
              </span>
            </Badge>
            <Badge variant="neutral" className="bg-white/10 text-white">
              {Number(pushStats.active_subscriptions ?? 0)} active devices
            </Badge>
          </>
        }
        successMessage={successMessage}
        errorMessage={errorMessage}
      />

      {!vapidConfigured && (
        <ToastBanner
          variant="warning"
          title="VAPID Push Keys Missing"
          message="In-app notifications will still deliver normally, but browser/mobile Web Push alerts require NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY environment variables."
        />
      )}

      {/* Push Diagnostics Strip */}
      <section
        aria-label="Web Push subscriber diagnostics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-muted">
              Active Devices
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-[#1C4425]">
              {Number(pushStats.active_subscriptions ?? 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-muted">
              Member Devices
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-[#1C4425]">
              {Number(pushStats.active_member_devices ?? 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-muted">
              Guest Devices
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-ink">
              {Number(pushStats.active_guest_devices ?? 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-muted">
              Unique Members
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-[#14532d]">
              {Number(pushStats.unique_member_subscribers ?? 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-muted">
              Inactive / Errored
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-muted">
              {Number(pushStats.inactive_subscriptions ?? 0)} /{" "}
              {Number(pushStats.errored_subscriptions ?? 0)}
            </p>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="size-5 text-forest" aria-hidden="true" />
            <span>Dispatch In-App &amp; Push Notification</span>
          </CardTitle>
          <CardDescription>
            Choose a target audience and write a concise message with an
            optional portal link. Subscribed phones and browsers receive a live
            Web Push alert immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={sendTargetedNotificationAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField id="notif-target" label="Target Audience" required>
              <Select
                name="target_type"
                defaultValue="verified_members"
                options={[
                  {
                    value: "all_push_subscribers",
                    label: "All Subscribed Devices + Active Members",
                  },
                  { value: "verified_members", label: "All Active Members" },
                  { value: "role", label: "Holders of a Specific Role" },
                  { value: "single_member", label: "Single Member" },
                ]}
              />
            </FormField>

            <FormField id="notif-cat" label="Notification Category">
              <Select
                name="category"
                defaultValue="system"
                options={[
                  { value: "system", label: "System / Governance" },
                  { value: "announcements", label: "Announcements" },
                  { value: "events", label: "Events" },
                  { value: "opportunities", label: "Opportunities" },
                  { value: "marketplace", label: "Marketplace" },
                  { value: "membership", label: "Membership" },
                ]}
              />
            </FormField>

            <FormField
              id="notif-role"
              label="Target Role (when Role selected)"
            >
              <Select
                name="target_role_id"
                placeholder="Select role..."
                options={(roles ?? []).map((r) => ({
                  value: r.id,
                  label: r.name,
                }))}
              />
            </FormField>

            <FormField
              id="notif-member"
              label="Target Member (when Single Member selected)"
            >
              <Select
                name="target_user_id"
                placeholder="Select member..."
                options={(members ?? []).map((m) => ({
                  value: m.id,
                  label: `${m.full_name || "Unnamed"} (${m.membership_number ?? m.id.slice(0, 8)})`,
                }))}
              />
            </FormField>

            <FormField
              id="notif-title"
              label="Title"
              required
              className="sm:col-span-2"
            >
              <Input
                name="title"
                required
                placeholder="e.g. Saturday Estate Clean-Up Reminder"
              />
            </FormField>

            <FormField
              id="notif-body"
              label="Message"
              required
              className="sm:col-span-2"
            >
              <Textarea
                name="body"
                rows={3}
                required
                placeholder="Write concise, actionable notification details..."
              />
            </FormField>

            <FormField
              id="notif-link"
              label="Portal Link Path (Optional)"
              className="sm:col-span-2"
            >
              <Input
                name="link_url"
                placeholder="e.g. /events or /member/announcements"
              />
            </FormField>

            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Sending..."
                confirmMessage="Dispatch this notification to the selected audience now?"
              >
                Send Notification
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {canViewAudit && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Broadcast History</CardTitle>
            <CardDescription>
              Audit log of recent targeted notifications and Web Push dispatches.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveTable
              caption="Recent notification broadcasts"
              srOnlyCaption
              data={recentBroadcasts ?? []}
              getRowKey={(row) => row.id}
              emptyState={
                <EmptyState
                  title="No broadcasts sent yet"
                  description="Targeted notifications dispatched above will be logged here."
                />
              }
              columns={[
                {
                  key: "summary",
                  header: "Dispatch Summary",
                  render: (row) => (
                    <span className="text-sm text-ink break-words">
                      {row.summary}
                    </span>
                  ),
                },
                {
                  key: "created_at",
                  header: "Sent At",
                  render: (row) => (
                    <span className="text-xs text-muted whitespace-nowrap">
                      {formatDateTime(row.created_at)}
                    </span>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
