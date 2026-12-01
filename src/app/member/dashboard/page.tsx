import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Megaphone,
  ShieldCheck,
  Store,
  UserCheck,
} from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EVENT_CATEGORY_LABELS, formatDate, formatDateTime } from "@/lib/format";
import { DigitalCard } from "@/components/membership/DigitalCard";
import { AnimatedProgressBar } from "@/components/animate-ui";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
  StickerBadge,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";

const ORANGE_CTA_CLASSES =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#D64215] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-[background-color,transform] duration-150 ease-out hover:bg-[#B8350E] active:bg-[#9E2E0C] motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FEB835] select-none cursor-pointer";

export default async function MemberDashboardPage() {
  const ctx = await requireAuth("/member/dashboard");
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [
    { data: privateDetails },
    { count: skillsCount },
    { data: latestApp },
    { data: activeCard },
    { count: savedOppsCount },
    { data: myBusinesses },
    { count: unreadNotifications },
    { count: activeRsvpsCount },
    { data: announcements },
    { data: upcomingEvents },
  ] = await Promise.all([
    supabase
      .from("member_private_details")
      .select("phone, street_name, house_number, residency_status")
      .eq("user_id", ctx.user.id)
      .maybeSingle(),
    supabase
      .from("member_skills")
      .select("skill_id", { count: "exact", head: true })
      .eq("user_id", ctx.user.id),
    supabase
      .from("membership_applications")
      .select("id, status, clarification_request_note, submitted_at")
      .eq("user_id", ctx.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("membership_cards")
      .select("membership_number, verification_token, issued_at, status")
      .eq("user_id", ctx.user.id)
      .eq("status", "active")
      .order("issued_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("saved_opportunities")
      .select("opportunity_id", { count: "exact", head: true })
      .eq("user_id", ctx.user.id),
    supabase
      .from("businesses")
      .select("id, name, status")
      .eq("owner_id", ctx.user.id)
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ctx.user.id)
      .eq("is_read", false),
    supabase
      .from("event_registrations")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ctx.user.id)
      .eq("status", "registered"),
    supabase
      .from("announcements")
      .select("id, title, excerpt, audience, priority, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(3),
    supabase
      .from("events")
      .select("id, title, category, start_at, venue, venue_tbd, time_tbd, visibility")
      .eq("status", "published")
      .gte("start_at", nowIso)
      .order("start_at", { ascending: true })
      .limit(3),
  ]);

  const profile = ctx.profile;
  const fullName = profile?.full_name?.trim() || "TPYA Member";
  const firstName = fullName.split(/\s+/)[0] || "Member";
  const membershipStatus = profile?.membership_status ?? "visitor";

  // Calculate profile completion percentage
  const completionChecks = [
    { label: "Full name", done: Boolean(profile?.full_name?.trim()) },
    { label: "Profile photo", done: Boolean(profile?.avatar_url) },
    { label: "Occupation", done: Boolean(profile?.occupation?.trim()) },
    { label: "Employment status", done: Boolean(profile?.employment_status?.trim()) },
    { label: "Industry", done: Boolean(profile?.industry?.trim()) },
    { label: "Education", done: Boolean(profile?.education_qualification?.trim()) },
    { label: "Short bio", done: Boolean(profile?.bio?.trim()) },
    { label: "Interests", done: (profile?.interests?.length ?? 0) > 0 },
    { label: "Skills", done: (skillsCount ?? 0) > 0 },
    { label: "Phone number", done: Boolean(privateDetails?.phone?.trim()) },
    { label: "Estate street address", done: Boolean(privateDetails?.street_name?.trim()) },
  ];
  const completedCount = completionChecks.filter((item) => item.done).length;
  const completionPct = Math.round((completedCount / completionChecks.length) * 100);
  const missingItems = completionChecks.filter((item) => !item.done);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const verificationUrl = activeCard
    ? `${siteUrl}/verify/${activeCard.verification_token}`
    : null;

  // Outstanding actions
  const outstandingActions: {
    id: string;
    title: string;
    description: string;
    href: string;
    cta: string;
  }[] = [];

  if (membershipStatus === "clarification_requested") {
    outstandingActions.push({
      id: "clarification",
      title: "Clarification requested on your application",
      description:
        latestApp?.clarification_request_note ||
        "Membership reviewers requested additional information before verification.",
      href: "/member/membership#clarification",
      cta: "Respond Now",
    });
  } else if (membershipStatus === "visitor" || membershipStatus === "applicant") {
    outstandingActions.push({
      id: "apply",
      title: "Complete your TPYA membership application",
      description:
        "Submit your Trademore Estate, Ubani, Umuahia residency verification to unlock your Digital ID Card and member privileges.",
      href: "/join",
      cta: "Apply for Membership",
    });
  }

  if (completionPct < 100) {
    outstandingActions.push({
      id: "profile",
      title: `Complete your profile (${completionPct}%)`,
      description: `Add ${missingItems
        .slice(0, 3)
        .map((m) => m.label.toLowerCase())
        .join(", ")} to strengthen your profile.`,
      href: "/member/profile",
      cta: "Update Profile",
    });
  }

  if ((unreadNotifications ?? 0) > 0) {
    outstandingActions.push({
      id: "notifications",
      title: `You have ${unreadNotifications} unread notification${unreadNotifications === 1 ? "" : "s"}`,
      description: "Check updates on your applications, events, and association notices.",
      href: "/member/notifications",
      cta: "Open Inbox",
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
      {/* Compact Welcome Banner */}
      <header className="relative overflow-hidden rounded-2xl bg-[#1C4425] p-4 text-white shadow-xs sm:rounded-3xl sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 hidden size-52 rounded-full bg-[#93D35C]/15 blur-2xl sm:block"
        />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-5">
          <div className="min-w-0 space-y-2 sm:space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden sm:block">
                <StickerBadge
                  variant="orange"
                  tilt="left"
                  className="bg-[#D64215] text-white"
                >
                  Member Hub
                </StickerBadge>
              </div>
              <StatusBadge status={membershipStatus} />
            </div>

            <h1 className="font-display text-xl font-extrabold tracking-tight text-white sm:text-3xl break-words">
              Welcome back, {firstName}
            </h1>

            <p className="hidden max-w-2xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:block sm:text-base">
              Your Trademore Progressive Youth Association personal dashboard — track
              applications, opportunities, events, and your Digital ID.
            </p>
          </div>

          <div className="shrink-0">
            <Link
              href="/opportunities"
              className={`${ORANGE_CTA_CLASSES} w-full sm:w-auto`}
            >
              <span>Explore Opportunities</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Clarification Banner */}
      {membershipStatus === "clarification_requested" && (
        <ToastBanner
          variant="warning"
          title="Clarification Requested on Your Membership Application"
          message={
            latestApp?.clarification_request_note ||
            "Please review the reviewer note and submit your clarification response."
          }
          action={
            <Link
              href="/member/membership#clarification"
              className={`${ORANGE_CTA_CLASSES} w-full sm:w-auto`}
            >
              <span>Respond to Clarification</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          }
        />
      )}

      {/* Visitor / Applicant CTA */}
      {(membershipStatus === "visitor" || membershipStatus === "applicant") && (
        <Card className="rounded-2xl border-[#DCE7D8] bg-gradient-to-br from-[#F1F8E7] via-white to-[#FFF4EE] sm:rounded-3xl">
          <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between sm:gap-4 sm:p-6">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="forest"
                  className="border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
                >
                  Membership Onboarding
                </Badge>
                <StatusBadge status={membershipStatus} />
              </div>
              <h2 className="font-display text-base font-bold text-[#1C4425] sm:text-xl">
                Ready to activate your TPYA membership?
              </h2>
              <p className="hidden font-sans text-sm leading-relaxed text-muted sm:block">
                Complete your Trademore Estate, Ubani, Umuahia youth profile to
                instantly receive your official QR-verifiable Digital Membership Card
                and list your business.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap md:shrink-0">
              <Link href="/join" className={`${ORANGE_CTA_CLASSES} w-full sm:w-auto`}>
                <span>Complete Registration</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href="/member/membership"
                className={buttonStyles({
                  variant: "outline",
                  pill: true,
                  className: "w-full bg-white sm:w-auto",
                })}
              >
                Check Status
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 2x2 Mobile / 4-Col Desktop Quick-Action Stats Grid */}
      <section
        aria-label="Member summary metrics"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
      >
        <Link
          href="/member/saved-opportunities"
          className="group min-w-0 rounded-2xl border border-[#DCE7D8] bg-white p-3.5 transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/45 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-[#1C4425] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-muted sm:text-xs">
              Saved Opps
            </span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:bg-[#D64215] group-hover:text-white sm:size-10">
              <Award className="size-4 sm:size-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#1C4425] sm:mt-3 sm:text-3xl">
            {savedOppsCount ?? 0}
          </p>
          <p className="mt-0.5 truncate text-xs font-semibold text-[#B8350E] group-hover:underline">
            Saved list
          </p>
        </Link>

        <Link
          href="/member/businesses"
          className="group min-w-0 rounded-2xl border border-[#DCE7D8] bg-white p-3.5 transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/45 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-[#1C4425] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-muted sm:text-xs">
              My Business
            </span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:bg-[#D64215] group-hover:text-white sm:size-10">
              <Store className="size-4 sm:size-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#1C4425] sm:mt-3 sm:text-3xl">
            {myBusinesses?.length ?? 0}
          </p>
          <p className="mt-0.5 truncate text-xs font-semibold text-[#B8350E] group-hover:underline">
            {ctx.isVerifiedMember ? "Manage shop" : "Verify to list"}
          </p>
        </Link>

        <Link
          href="/member/events"
          className="group min-w-0 rounded-2xl border border-[#DCE7D8] bg-white p-3.5 transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/45 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-[#1C4425] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-muted sm:text-xs">
              RSVPs
            </span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:bg-[#D64215] group-hover:text-white sm:size-10">
              <Calendar className="size-4 sm:size-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#1C4425] sm:mt-3 sm:text-3xl">
            {activeRsvpsCount ?? 0}
          </p>
          <p className="mt-0.5 truncate text-xs font-semibold text-[#B8350E] group-hover:underline">
            Event passes
          </p>
        </Link>

        <Link
          href="/member/notifications"
          className="group min-w-0 rounded-2xl border border-[#DCE7D8] bg-white p-3.5 transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/45 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-[#1C4425] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-muted sm:text-xs">
              Alerts
            </span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:bg-[#D64215] group-hover:text-white sm:size-10">
              <Bell className="size-4 sm:size-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#1C4425] sm:mt-3 sm:text-3xl">
            {unreadNotifications ?? 0}
          </p>
          <p className="mt-0.5 truncate text-xs font-semibold text-[#B8350E] group-hover:underline">
            Open inbox
          </p>
        </Link>
      </section>

      {/* Profile Completion (hidden at 100%) + Outstanding Actions */}
      {(completionPct < 100 || outstandingActions.length > 0) && (
        <div
          className={[
            "grid grid-cols-1 gap-4 sm:gap-5",
            completionPct < 100 ? "lg:grid-cols-2" : "",
          ].join(" ")}
        >
          {completionPct < 100 && (
            <Card className="rounded-2xl border-[#DCE7D8] bg-white">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex min-w-0 items-center gap-2 text-base text-[#1C4425] sm:text-lg">
                    <UserCheck className="size-4.5 shrink-0 text-[#1C4425] sm:size-5" aria-hidden="true" />
                    <span>Profile Completion</span>
                  </CardTitle>
                  <Badge
                    variant="gold"
                    className="border-[#FEB835] bg-[#FFF4D6] text-[#6D4E0E]"
                  >
                    {completionPct}%
                  </Badge>
                </div>
                <CardDescription className="hidden sm:block">
                  Keep your skills, occupation, and residency record accurate.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-2">
                <AnimatedProgressBar
                  percentage={completionPct}
                  ariaLabel="Profile completion percentage"
                  className="h-3 w-full overflow-hidden rounded-full bg-[#E5F0D5]"
                  barClassName="h-full w-full origin-left rounded-full bg-[#1C4425]"
                />

                <p className="font-sans text-xs text-muted sm:text-sm">
                  Remaining:{" "}
                  <span className="font-medium text-[#1C4425]">
                    {missingItems.slice(0, 3).map((item) => item.label).join(", ")}
                    {missingItems.length > 3 ? ` +${missingItems.length - 3} more` : ""}
                  </span>
                </p>

                <Link
                  href="/member/profile"
                  className={buttonStyles({
                    variant: "secondary",
                    size: "sm",
                    pill: true,
                  })}
                >
                  Update Profile
                </Link>
              </CardContent>
            </Card>
          )}

          <Card className="rounded-2xl border-[#DCE7D8] bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="flex min-w-0 items-center gap-2 text-base text-[#1C4425] sm:text-lg">
                <ShieldCheck className="size-4.5 shrink-0 text-[#D64215] sm:size-5" aria-hidden="true" />
                <span>Next Steps</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              {outstandingActions.length === 0 ? (
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7] p-3.5 text-sm font-semibold text-[#1C4425]">
                  <CheckCircle2 className="size-5 shrink-0 text-[#1C4425]" aria-hidden="true" />
                  <span>You are all caught up!</span>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {outstandingActions.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col gap-2.5 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-bold text-[#1C4425] break-words">
                          {item.title}
                        </p>
                        <p className="font-sans text-xs leading-relaxed text-muted">
                          {item.description}
                        </p>
                      </div>
                      <Link
                        href={item.href}
                        className={
                          item.id === "apply" || item.id === "clarification"
                            ? `${ORANGE_CTA_CLASSES} shrink-0 text-xs sm:text-sm`
                            : buttonStyles({
                                variant: "outline",
                                size: "sm",
                                pill: true,
                                className: "shrink-0 bg-white",
                              })
                        }
                      >
                        {item.cta}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Digital Card Preview (for Verified Members) */}
      {ctx.isVerifiedMember && activeCard && verificationUrl && (
        <section aria-labelledby="digital-card-preview-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="digital-card-preview-heading"
              className="font-display text-lg font-bold text-[#1C4425] sm:text-xl"
            >
              Digital Membership Card
            </h2>
            <Link
              href="/member/membership"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[#B8350E] hover:underline"
            >
              Full Card &amp; History
            </Link>
          </div>
          <DigitalCard
            fullName={fullName}
            membershipNumber={activeCard.membership_number}
            status={membershipStatus}
            issuedAt={activeCard.issued_at}
            verificationUrl={verificationUrl}
            avatarUrl={profile?.avatar_url}
          />
        </section>
      )}

      {/* Latest Announcements + Upcoming Events */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
        <Card className="rounded-2xl border-[#DCE7D8] bg-white">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex min-w-0 items-center gap-2 text-base text-[#1C4425] sm:text-lg">
                <Megaphone className="size-4.5 shrink-0 text-[#D64215] sm:size-5" aria-hidden="true" />
                <span>Latest Announcements</span>
              </CardTitle>
              <Link
                href="/member/announcements"
                className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap text-xs font-semibold text-[#B8350E] hover:underline sm:text-sm"
              >
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {!announcements || announcements.length === 0 ? (
              <EmptyState
                title="No announcements yet"
                description="Official notices and community updates will appear here."
              />
            ) : (
              <ul className="space-y-2.5">
                {announcements.map((item) => (
                  <li
                    key={item.id}
                    className="min-w-0 space-y-1 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/65 p-3.5"
                  >
                    {(item.priority === "urgent" ||
                      item.priority === "important" ||
                      item.audience === "members") && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(item.priority === "urgent" ||
                          item.priority === "important") && (
                          <Badge
                            variant={item.priority === "urgent" ? "danger" : "gold"}
                          >
                            {item.priority}
                          </Badge>
                        )}
                        {item.audience === "members" && (
                          <Badge variant="forest">Members Only</Badge>
                        )}
                      </div>
                    )}
                    <h3 className="font-display text-sm font-bold text-[#1C4425] break-words sm:text-base">
                      {item.title}
                    </h3>
                    {item.excerpt && (
                      <p className="font-sans text-xs leading-relaxed text-muted line-clamp-2">
                        {item.excerpt}
                      </p>
                    )}
                    <p className="text-[11px] font-medium text-muted">
                      {formatDate(item.published_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[#DCE7D8] bg-white">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex min-w-0 items-center gap-2 text-base text-[#1C4425] sm:text-lg">
                <Briefcase className="size-4.5 shrink-0 text-[#1C4425] sm:size-5" aria-hidden="true" />
                <span>Upcoming Events</span>
              </CardTitle>
              <Link
                href="/member/events"
                className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap text-xs font-semibold text-[#B8350E] hover:underline sm:text-sm"
              >
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {!upcomingEvents || upcomingEvents.length === 0 ? (
              <EmptyState
                title="No upcoming events"
                description="Upcoming association meetings, cleanups, and workshops will appear here."
              />
            ) : (
              <ul className="space-y-2.5">
                {upcomingEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="min-w-0 space-y-1 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/65 p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant="forest"
                        className="border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
                      >
                        {EVENT_CATEGORY_LABELS[ev.category] ?? ev.category}
                      </Badge>
                      {ev.visibility === "members_only" && (
                        <Badge variant="gold">Members Only</Badge>
                      )}
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#1C4425] break-words sm:text-base">
                      {ev.title}
                    </h3>
                    <p className="text-xs font-medium text-muted break-words">
                      {formatDateTime(ev.start_at, { timeTbd: ev.time_tbd })}
                      {" · "}
                      {ev.venue_tbd
                        ? "Venue unconfirmed"
                        : ev.venue || "Trademore Estate, Ubani"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
