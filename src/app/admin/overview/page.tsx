import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  Briefcase,
  Calendar,
  Flag,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Shield,
  Store,
  Users,
} from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import {
  Badge,
  Breadcrumbs,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ResponsiveTable,
  SparkAccent,
  StickerBadge,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";
import { getSearchParamValue } from "@/components/admin";
import { AnimatedNumber, Reveal, RevealGroup } from "@/components/animate-ui";

interface StatCardItem {
  key: string;
  label: string;
  value: number;
  hint: string;
  href: string;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp, supabase] = await Promise.all([
    requireAnyOfficer(),
    searchParams,
    createClient(),
  ]);

  const errorCode = getSearchParamValue(sp.error);
  const errorMessage =
    errorCode === "forbidden"
      ? "You do not have permission to open that module."
      : errorCode || undefined;
  const successMessage = getSearchParamValue(sp.success) || undefined;

  const perms = ctx.permissions;
  const canMembers = hasPermission(perms, "members.read");
  const canOpps = hasPermission(perms, "opportunities.moderate");
  const canBiz = hasPermission(perms, "marketplace.moderate");
  const canEvents = hasAnyPermission(perms, ["events.manage", "events.checkin"]);
  const canAnnouncements = hasAnyPermission(perms, [
    "announcements.create",
    "announcements.publish",
  ]);
  const canBroadcasts = hasPermission(perms, "notifications.send");
  const canEnquiries = hasAnyPermission(perms, [
    "enquiries.manage",
    "enquiries.manage_sensitive",
    "welfare.manage",
  ]);
  const canSensitiveEnquiries = hasAnyPermission(perms, [
    "enquiries.manage_sensitive",
    "welfare.manage",
  ]);
  const canAudit = hasPermission(perms, "audit.view");
  const canPushStats = hasAnyPermission(perms, [
    "notifications.send",
    "settings.manage",
    "audit.view",
  ]);

  const nowIso = new Date().toISOString();

  const [
    verifiedMembersRes,
    totalMembersRes,
    pendingOppsRes,
    pendingBizRes,
    openReportsRes,
    pendingReviewsRes,
    upcomingEventsRes,
    openEnquiriesRes,
    pushStatsRes,
    auditLogsRes,
  ] = await Promise.all([
    canMembers
      ? supabase
          .from("member_profiles")
          .select("id", { count: "exact", head: true })
          .eq("membership_status", "verified")
      : Promise.resolve({ count: null }),
    canMembers
      ? supabase
          .from("member_profiles")
          .select("id", { count: "exact", head: true })
      : Promise.resolve({ count: null }),
    canOpps
      ? supabase
          .from("opportunities")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending_review")
      : Promise.resolve({ count: null }),
    canBiz
      ? supabase
          .from("businesses")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending_review")
      : Promise.resolve({ count: null }),
    canBiz
      ? supabase
          .from("listing_reports")
          .select("id", { count: "exact", head: true })
          .in("status", ["open", "reviewing"])
      : Promise.resolve({ count: null }),
    canBiz
      ? supabase
          .from("business_reviews")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending_review")
      : Promise.resolve({ count: null }),
    canEvents
      ? supabase
          .from("events")
          .select("id", { count: "exact", head: true })
          .eq("status", "published")
          .gte("start_at", nowIso)
      : Promise.resolve({ count: null }),
    canEnquiries
      ? (() => {
          let query = supabase
            .from("enquiries")
            .select("id", { count: "exact", head: true })
            .in("status", ["open", "in_progress"]);
          if (!canSensitiveEnquiries) {
            query = query.eq("is_sensitive", false);
          }
          return query;
        })()
      : Promise.resolve({ count: null }),
    canPushStats
      ? supabase.rpc("get_admin_push_stats")
      : Promise.resolve({ data: null }),
    canAudit
      ? supabase
          .from("audit_logs")
          .select("id, actor_id, action, entity_type, summary, created_at")
          .order("created_at", { ascending: false })
          .limit(8)
      : Promise.resolve({ data: null }),
  ]);

  const pushStats = (pushStatsRes.data ?? {}) as {
    active_subscriptions?: number;
    active_member_devices?: number;
    active_guest_devices?: number;
  };

  const cards: StatCardItem[] = [];
  if (canMembers) {
    const totalCount = totalMembersRes.count ?? 0;
    cards.push({
      key: "members",
      label: "Active Members",
      value: verifiedMembersRes.count ?? 0,
      hint: `${totalCount} total accounts · Auto-registration active`,
      href: "/admin/members",
      Icon: Users,
    });
  }
  if (canOpps) {
    cards.push({
      key: "opps",
      label: "Pending Opportunities",
      value: pendingOppsRes.count ?? 0,
      hint: "Member submissions awaiting review",
      href: "/admin/opportunities",
      Icon: Briefcase,
    });
  }
  if (canBiz) {
    cards.push({
      key: "biz",
      label: "Pending Businesses",
      value: pendingBizRes.count ?? 0,
      hint: "Marketplace verification queue",
      href: "/admin/businesses",
      Icon: Store,
    });
    cards.push({
      key: "reports",
      label: "Open Listing Reports",
      value: openReportsRes.count ?? 0,
      hint: "Flagged marketplace items",
      href: "/admin/listings",
      Icon: Flag,
    });
    cards.push({
      key: "reviews",
      label: "Pending Reviews",
      value: pendingReviewsRes.count ?? 0,
      hint: "Business reviews awaiting moderation",
      href: "/admin/reviews",
      Icon: MessageSquare,
    });
  }
  if (canEvents) {
    cards.push({
      key: "events",
      label: "Upcoming Events",
      value: upcomingEventsRes.count ?? 0,
      hint: "Published future events",
      href: "/admin/events",
      Icon: Calendar,
    });
  }
  if (canEnquiries) {
    cards.push({
      key: "enquiries",
      label: canSensitiveEnquiries
        ? "Open Enquiries"
        : "Open General Enquiries",
      value: openEnquiriesRes.count ?? 0,
      hint: canSensitiveEnquiries
        ? "Includes confidential queues"
        : "Non-sensitive queues only",
      href: "/admin/contacts",
      Icon: Mail,
    });
  }
  if (canPushStats) {
    cards.push({
      key: "push",
      label: "Active Push Devices",
      value: Number(pushStats.active_subscriptions ?? 0),
      hint: `${Number(pushStats.active_member_devices ?? 0)} member · ${Number(pushStats.active_guest_devices ?? 0)} guest`,
      href: "/admin/notifications",
      Icon: Bell,
    });
  }

  const officerRoles = ctx.roles.filter((r) => r.slug !== "member");
  const auditLogs = auditLogsRes.data ?? [];

  const actorIds = Array.from(
    new Set(
      auditLogs
        .map((row) => row.actor_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const { data: actorProfiles } =
    actorIds.length > 0 && canMembers
      ? await supabase
          .from("member_profiles")
          .select("id, full_name")
          .in("id", actorIds)
      : { data: [] };
  const actorMap = new Map(
    (actorProfiles ?? []).map((p) => [p.id, p.full_name]),
  );

  return (
    <div className="space-y-6">
      <Reveal inView={false} offset={10} asChild>
        <header className="space-y-4">
          <Breadcrumbs items={[{ label: "Admin" }, { label: "Overview" }]} />

          <div className="relative overflow-hidden rounded-3xl bg-[#1C4425] p-5 text-white shadow-sm sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-[#93D35C]/15 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 left-1/3 size-44 rounded-full bg-[#D64215]/20 blur-2xl"
            />

            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StickerBadge
                    variant="orange"
                    tilt="left"
                    className="bg-[#D64215] text-white"
                  >
                    Executive Command
                  </StickerBadge>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#93D35C]/35 bg-[#93D35C]/15 px-3 py-1 text-xs font-semibold text-[#E5F0D5]">
                    <span
                      className="size-2 rounded-full bg-[#93D35C]"
                      aria-hidden="true"
                    />
                    Auto-Membership Active
                  </span>
                  {officerRoles.map((role) => (
                    <Badge
                      key={role.assignmentId}
                      variant="neutral"
                      className="border-white/25 bg-white/10 text-white"
                    >
                      {role.name}
                    </Badge>
                  ))}
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-[#E5F0D5]">
                    {perms.length} active permissions
                  </span>
                </div>

                <div className="flex items-start gap-2">
                  <h1 className="min-w-0 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    Executive Operations Overview
                  </h1>
                  <SparkAccent color="lime" className="-mt-1 size-6 shrink-0" />
                </div>

                <p className="max-w-3xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
                  Live operational metrics, moderation queues, and governance tools
                  for Trademore Estate, Ubani, Umuahia — strictly scoped to your
                  assigned role permissions.
                </p>

                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FEB835]">
                  <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Trademore Progressive Youth Association · Abia State
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                {canAnnouncements && (
                  <Link
                    href="/admin/announcements"
                    className={buttonStyles({
                      variant: "orange",
                      pill: true,
                      size: "sm",
                    })}
                  >
                    <Megaphone className="size-4" aria-hidden="true" />
                    <span>New Announcement</span>
                  </Link>
                )}
                {canBroadcasts && (
                  <Link
                    href="/admin/notifications"
                    className={buttonStyles({
                      variant: "white",
                      pill: true,
                      size: "sm",
                    })}
                  >
                    <Bell className="size-4" aria-hidden="true" />
                    <span>Send Broadcast</span>
                  </Link>
                )}
                {canAudit && (
                  <Link
                    href="/admin/audit-logs"
                    className={buttonStyles({
                      variant: "white",
                      pill: true,
                      size: "sm",
                    })}
                  >
                    <span>Audit Logs</span>
                  </Link>
                )}
              </div>
            </div>
          </div>

          {successMessage && (
            <ToastBanner
              variant="success"
              message={successMessage}
              dismissible
            />
          )}
          {errorMessage && (
            <ToastBanner variant="error" message={errorMessage} dismissible />
          )}
        </header>
      </Reveal>

      {cards.length > 0 ? (
        <section
          aria-label="Operational summary cards"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <RevealGroup inView={false} holdDelay={40}>
            {cards.map((item) => {
              const Icon = item.Icon;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className="group block min-w-0 rounded-2xl focus-visible:outline-[#1C4425]"
                >
                  <Card
                    interactive
                    className="h-full rounded-2xl border-[#DCE7D8] bg-white shadow-none transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/40 motion-safe:hover:-translate-y-0.5"
                  >
                    <CardContent className="flex items-start justify-between gap-4 p-5">
                      <div className="min-w-0 space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted">
                          {item.label}
                        </p>
                        <p className="font-display text-3xl font-extrabold tracking-tight text-[#1C4425]">
                          <AnimatedNumber value={item.value} />
                        </p>
                        <p className="font-sans text-xs font-medium text-muted">
                          {item.hint}
                        </p>
                      </div>
                      <div
                        className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:border-[#D64215] group-hover:bg-[#D64215] group-hover:text-white"
                        aria-hidden="true"
                      >
                        <Icon className="size-5" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </RevealGroup>
        </section>
      ) : (
        <EmptyState
          icon={<Shield className="size-6" />}
          title="Role Workspace Ready"
          description="Use the navigation menu to open the specific governance modules assigned to your role."
        />
      )}

      {canAudit && (
        <Reveal delay={120}>
          <Card className="rounded-2xl border-[#DCE7D8] bg-white shadow-none">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <CardTitle className="text-[#1C4425]">
                  Recent Audit Activity
                </CardTitle>
                <CardDescription>
                  Latest immutable governance and moderation actions across the
                  portal.
                </CardDescription>
              </div>
              <Link
                href="/admin/audit-logs"
                className={buttonStyles({
                  variant: "outline",
                  size: "sm",
                  pill: true,
                  className: "w-full shrink-0 sm:w-auto",
                })}
              >
                View Full Audit Log
              </Link>
            </CardHeader>
            <CardContent>
              <ResponsiveTable
                caption="Recent audit log entries"
                srOnlyCaption
                data={auditLogs}
                getRowKey={(row) => row.id}
                emptyState={
                  <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#DCE7D8] bg-[#F1F8E7]/65 px-5 py-8 text-center">
                    <Image
                      src="/illustrations/empty-governance.jpg"
                      alt=""
                      width={480}
                      height={360}
                      className="mb-4 h-auto w-full max-w-[180px] rounded-2xl object-contain"
                    />
                    <h3 className="font-display text-base font-bold text-[#1C4425]">
                      No audit activity recorded yet
                    </h3>
                    <p className="mt-1 max-w-md font-sans text-sm text-muted">
                      Actions performed by officers will appear here automatically.
                    </p>
                  </div>
                }
                columns={[
                  {
                    key: "action",
                    header: "Action",
                    render: (row) => (
                      <Badge
                        variant="forest"
                        className="break-all border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
                      >
                        {row.action}
                      </Badge>
                    ),
                  },
                  {
                    key: "entity",
                    header: "Entity",
                    render: (row) => (
                      <span className="break-all text-xs font-semibold text-muted">
                        {row.entity_type}
                      </span>
                    ),
                  },
                  {
                    key: "summary",
                    header: "Summary",
                    render: (row) => (
                      <div className="space-y-0.5">
                        <p className="break-words text-sm text-[#1C4425]">
                          {row.summary}
                        </p>
                        {row.actor_id && (
                          <p className="text-xs text-muted">
                            By:{" "}
                            {actorMap.get(row.actor_id) ||
                              row.actor_id.slice(0, 8)}
                          </p>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: "created_at",
                    header: "Timestamp",
                    render: (row) => (
                      <span className="whitespace-nowrap text-xs text-muted">
                        {formatDateTime(row.created_at)}
                      </span>
                    ),
                  },
                ]}
              />
            </CardContent>
          </Card>
        </Reveal>
      )}
    </div>
  );
}
