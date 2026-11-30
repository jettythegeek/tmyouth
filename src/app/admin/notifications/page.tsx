import { Bell } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Select,
  Textarea,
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
        description="Dispatching targeted in-app member notifications requires notifications.send."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [{ data: roles }, { data: members }] = await Promise.all([
    supabase.from("roles").select("id, name, slug").order("name"),
    hasPermission(ctx.permissions, "members.read")
      ? supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .order("full_name")
          .limit(200)
      : Promise.resolve({ data: [] }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Targeted Notifications & Push Broadcasts"
        description="Send in-app and Web Push notifications to subscribed devices, verified members, holders of a specific role, or an individual member. Every dispatch is logged to the audit trail."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Broadcasts" },
        ]}
        successMessage={successMessage}
        errorMessage={errorMessage}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="size-5 text-forest" aria-hidden="true" />
            <span>Dispatch In-App &amp; Push Notification</span>
          </CardTitle>
          <CardDescription>
            Choose a target audience and write a concise message with an optional portal link. Subscribed phones and browsers receive a live Web Push alert immediately.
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
                  { value: "all_push_subscribers", label: "All Subscribed Devices + Verified Members" },
                  { value: "verified_members", label: "All Verified Members" },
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
              <ActionSubmitButton pendingLabel="Sending...">
                Send Notification
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
