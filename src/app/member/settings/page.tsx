import { Bell, ShieldCheck } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import {
  DataSubjectRequestForm,
  DirectoryPrivacyForm,
  NotificationPreferencesForm,
} from "@/components/member/SettingsForms";
import { PushNotificationManager } from "@/components/pwa/PushNotificationManager";
import { SignOutButton } from "@/components/pwa/SignOutButton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatusBadge,
  ToastBanner,
} from "@/components/ui";

export default async function MemberSettingsPage() {
  const ctx = await requireAuth("/member/settings");
  const supabase = await createClient();

  const [{ data: notifPrefs }, { data: privateDetails }] = await Promise.all([
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", ctx.user.id)
      .maybeSingle(),
    supabase
      .from("member_private_details")
      .select("email, data_request_status, data_request_note, data_requested_at")
      .eq("user_id", ctx.user.id)
      .maybeSingle(),
  ]);

  const prefs = {
    push_enabled: notifPrefs?.push_enabled ?? true,
    email_enabled: notifPrefs?.email_enabled ?? true,
    sms_enabled: notifPrefs?.sms_enabled ?? false,
    whatsapp_enabled: notifPrefs?.whatsapp_enabled ?? false,
    in_app_announcements: notifPrefs?.in_app_announcements ?? true,
    in_app_events: notifPrefs?.in_app_events ?? true,
    in_app_opportunities: notifPrefs?.in_app_opportunities ?? true,
    in_app_marketplace: notifPrefs?.in_app_marketplace ?? true,
    in_app_messages: notifPrefs?.in_app_messages ?? true,
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="Privacy & Settings"
        description="Control directory visibility, notification channels, NDPA data rights, and account sign-out."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Privacy & Settings" },
        ]}
      />

      {/* Directory Privacy */}
      <Card>
        <CardHeader>
          <CardTitle>Directory Visibility</CardTitle>
          <CardDescription>
            Choose whether verified TPYA members can view your professional profile in the member directory.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DirectoryPrivacyForm
            directoryOptIn={ctx.profile?.directory_opt_in ?? false}
            showEmailInDirectory={ctx.profile?.show_email_in_directory ?? false}
            showPhoneInDirectory={ctx.profile?.show_phone_in_directory ?? false}
          />
        </CardContent>
      </Card>

      {/* Free Push Notifications (Device Subscription) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="size-5 text-forest" aria-hidden="true" />
            <span>Push Notifications on This Device</span>
          </CardTitle>
          <CardDescription>
            Enable free browser &amp; mobile push alerts so you never miss new announcements, opportunities, events, or buyer/seller marketplace messages.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PushNotificationManager signedIn />
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
          <CardDescription>
            Manage how TPYA notifies you about announcements, events, opportunities, and marketplace updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NotificationPreferencesForm prefs={prefs} />
        </CardContent>
      </Card>

      {/* NDPA Data Subject Request */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 shrink-0 text-forest" aria-hidden="true" />
            <span>NDPA Data Subject Request</span>
          </CardTitle>
          <CardDescription>
            Exercise your rights under the Nigeria Data Protection Act (Access, Correction, or Deletion).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {privateDetails?.data_request_status && (
            <ToastBanner
              variant="info"
              title="Latest NDPA Request Status"
              message={`${privateDetails.data_request_note || "Request recorded"} (${
                privateDetails.data_requested_at
                  ? formatDateTime(privateDetails.data_requested_at)
                  : "Submitted"
              })`}
              action={<StatusBadge status={privateDetails.data_request_status} />}
            />
          )}

          <DataSubjectRequestForm />
        </CardContent>
      </Card>

      {/* Sign Out */}
      <Card className="border-[#f5b8b8]">
        <CardHeader>
          <CardTitle>Session &amp; Sign Out</CardTitle>
          <CardDescription className="break-all">
            Signed in as{" "}
            {ctx.profile?.username
              ? `@${ctx.profile.username}`
              : (privateDetails?.email || ctx.profile?.full_name || "Member")}
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SignOutButton />
        </CardContent>
      </Card>
    </div>
  );
}
