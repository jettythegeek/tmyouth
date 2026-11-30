import Link from "next/link";
import { ArrowRight, Bell } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { RevealGroup } from "@/components/animate-ui";
import {
  MarkAllNotificationsReadButton,
  MarkNotificationReadButton,
} from "@/components/member/NotificationActions";
import { PushNotificationManager } from "@/components/pwa/PushNotificationManager";
import { Badge, Card, CardContent, EmptyState, buttonStyles } from "@/components/ui";

function resolveMemberNotificationHref(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  if (rawUrl === "/dashboard/card") return "/member/membership";
  if (rawUrl === "/dashboard") return "/member/dashboard";
  if (rawUrl === "/apply") return "/member/membership";
  return rawUrl;
}

export default async function MemberNotificationsPage() {
  const ctx = await requireAuth("/member/notifications");
  const supabase = await createClient();

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", ctx.user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const items = notifications ?? [];
  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="Notifications"
        description="Membership alerts, moderation updates, and event notifications."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Notifications" },
        ]}
        actions={
          <MarkAllNotificationsReadButton disabled={unreadCount === 0} />
        }
      />

      <PushNotificationManager compact signedIn />

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="size-6" />}
          title="No notifications yet"
          description="Updates on your membership application, events, and association notices will appear here."
        />
      ) : (
        <ul className="space-y-3">
          <RevealGroup holdDelay={45}>
            {items.map((item) => {
            const targetHref = resolveMemberNotificationHref(item.link_url);
            return (
              <li key={item.id}>
                <Card
                  className={
                    item.is_read
                      ? "bg-surface"
                      : "border-forest/40 bg-soft/45"
                  }
                >
                  <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.is_read && <Badge variant="forest">Unread</Badge>}
                        <Badge variant="neutral">{item.category}</Badge>
                        <span className="text-xs text-muted">
                          {formatDateTime(item.created_at)}
                        </span>
                      </div>
                      <h2 className="break-words font-display text-base font-bold text-ink">
                        {item.title}
                      </h2>
                      <p className="break-words text-sm text-ink/90 leading-relaxed">
                        {item.body}
                      </p>
                      {targetHref && (
                        <div className="pt-1">
                          <Link
                            href={targetHref}
                            className={buttonStyles({
                              variant: "ghost",
                              size: "sm",
                              className: "w-full justify-start !px-2 text-forest sm:w-auto",
                            })}
                          >
                            <span>Open related page</span>
                            <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                          </Link>
                        </div>
                      )}
                    </div>

                    {!item.is_read && (
                      <div className="w-full shrink-0 sm:w-auto">
                        <MarkNotificationReadButton notificationId={item.id} />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
          </RevealGroup>
        </ul>
      )}
    </div>
  );
}
