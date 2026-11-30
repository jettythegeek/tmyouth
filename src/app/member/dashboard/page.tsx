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
import {
  AnimatedNumber,
  AnimatedProgressBar,
  RevealGroup,
} from "@/components/animate-ui";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SparkAccent,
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
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Youth App Welcome Banner */}
      <header className="relative overflow-hidden rounded-3xl bg-[#1C4425] p-5 text-white shadow-sm sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-[#93D35C]/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 size-44 rounded-full bg-[#D64215]/20 blur-2xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <StickerBadge
                variant="orange"
                tilt="left"
                className="bg-[#D64215] text-white"
              >
                Member Hub
              </StickerBadge>
              <StatusBadge status={membershipStatus} />
            </div>

            <div className="flex items-start gap-2">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl break-words">
                Welcome back, {firstName}
              </h1>
              <SparkAccent color="lime" className="-mt-1 size-6" />
            </div>

            <p className="max-w-2xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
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
        <Card className="rounded-3xl border-[#DCE7D8] bg-gradient-to-br from-[#F1F8E7] via-white to-[#FFF4EE]">
          <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between sm:p-6">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="forest"
                  className="border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
                >
                  Membership Onboarding
                </Badge>
                <StatusBadge status={membershipStatus} />
              </div>
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                Ready to activate your TPYA membership?
              </h2>
              <p className="font-sans text-sm leading-relaxed text-muted">
                Complete your Trademore Estate, Ubani, Umuahia youth profile to
                instantly receive your official QR-verifiable Digital Membership Card
                and list your business.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap md:shrink-0">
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

      {/* Spacious Quick-Action Stats Grid */}
      <section
        aria-label="Member summary metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <RevealGroup inView={false} holdDelay={50}>
          <Link
            href="/member/saved-opportunities"
            className="group min-w-0 rounded-2xl border border-[#DCE7D8] bg-white p-5 transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/45 hover:shadow-xs motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#1C4425]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Saved Opps
              </span>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:bg-[#D64215] group-hover:text-white">
                <Award className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-extrabold text-[#1C4425]">
              <AnimatedNumber value={savedOppsCount ?? 0} />
            </p>
            <p className="mt-1 text-xs font-semibold text-[#B8350E] group-hover:underline">
              View saved opportunities
            </p>
          </Link>

          <Link
            href="/member/businesses"
            className="group min-w-0 rounded-2xl border border-[#DCE7D8] bg-white p-5 transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/45 hover:shadow-xs motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#1C4425]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                My Business
              </span>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:bg-[#D64215] group-hover:text-white">
                <Store className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-extrabold text-[#1C4425]">
              <AnimatedNumber value={myBusinesses?.length ?? 0} />
            </p>
            <p className="mt-1 text-xs font-semibold text-[#B8350E] group-hover:underline">
              {ctx.isVerifiedMember
                ? "Manage marketplace profile"
                : "Verification required"}
            </p>
          </Link>

          <Link
            href="/member/events"
            className="group min-w-0 rounded-2xl border border-[#DCE7D8] bg-white p-5 transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/45 hover:shadow-xs motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#1C4425]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Active RSVPs
              </span>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:bg-[#D64215] group-hover:text-white">
                <Calendar className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-extrabold text-[#1C4425]">
              <AnimatedNumber value={activeRsvpsCount ?? 0} />
            </p>
            <p className="mt-1 text-xs font-semibold text-[#B8350E] group-hover:underline">
              Manage event passes
            </p>
          </Link>

          <Link
            href="/member/notifications"
            className="group min-w-0 rounded-2xl border border-[#DCE7D8] bg-white p-5 transition-[transform,box-shadow,border-color,background-color] duration-200 hover:border-[#D64215]/45 hover:bg-[#FFF4EE]/45 hover:shadow-xs motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#1C4425]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Unread Alerts
              </span>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E7] text-[#1C4425] transition-colors group-hover:bg-[#D64215] group-hover:text-white">
                <Bell className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-extrabold text-[#1C4425]">
              <AnimatedNumber value={unreadNotifications ?? 0} />
            </p>
            <p className="mt-1 text-xs font-semibold text-[#B8350E] group-hover:underline">
              Open notification inbox
            </p>
          </Link>
        </RevealGroup>
      </section>

      {/* Profile Completion + Outstanding Actions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="rounded-2xl border-[#DCE7D8] bg-white">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex min-w-0 items-center gap-2 text-[#1C4425]">
                <UserCheck className="size-5 shrink-0 text-[#1C4425]" aria-hidden="true" />
                <span>Profile Completion</span>
              </CardTitle>
              <Badge
                variant={completionPct === 100 ? "success" : "gold"}
                className={
                  completionPct === 100
                    ? ""
                    : "border-[#FEB835] bg-[#FFF4D6] text-[#6D4E0E]"
                }
              >
                <AnimatedNumber value={completionPct} suffix="%" />
              </Badge>
            </div>
            <CardDescription>
              Keep your skills, occupation, and residency record accurate.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <AnimatedProgressBar
              percentage={completionPct}
              ariaLabel="Profile completion percentage"
              className="h-3.5 w-full overflow-hidden rounded-full bg-[#E5F0D5]"
              barClassName="h-full w-full origin-left rounded-full bg-[#1C4425]"
            />

            {missingItems.length > 0 ? (
              <p className="font-sans text-sm text-muted">
                Remaining:{" "}
                <span className="font-medium text-[#1C4425]">
                  {missingItems.map((item) => item.label).join(", ")}
                </span>
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532d]">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>Your profile is 100% complete!</span>
              </p>
            )}

            <Link
              href="/member/profile"
              className={buttonStyles({
                variant: "secondary",
                size: "sm",
                pill: true,
              })}
            >
              Edit Profile &amp; Skills
            </Link>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[#DCE7D8] bg-white">
          <CardHeader>
            <CardTitle className="flex min-w-0 items-center gap-2 text-[#1C4425]">
              <ShieldCheck className="size-5 shrink-0 text-[#D64215]" aria-hidden="true" />
              <span>Outstanding Actions</span>
            </CardTitle>
            <CardDescription>
              Recommended next steps for your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {outstandingActions.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7] p-4 text-sm font-semibold text-[#1C4425]">
                <CheckCircle2 className="size-5 shrink-0 text-[#1C4425]" aria-hidden="true" />
                <span>You are all caught up! No pending actions right now.</span>
              </div>
            ) : (
              <ul className="space-y-3">
                {outstandingActions.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/70 p-4 sm:flex-row sm:items-center sm:justify-between"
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

      {/* Digital Card Preview (for Verified Members) */}
      {ctx.isVerifiedMember && activeCard && verificationUrl && (
        <section aria-labelledby="digital-card-preview-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="digital-card-preview-heading"
              className="font-display text-xl font-bold text-[#1C4425]"
            >
              Digital Membership Card
            </h2>
            <Link
              href="/member/membership"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[#B8350E] hover:underline"
            >
              Full Membership &amp; History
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
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="rounded-2xl border-[#DCE7D8] bg-white">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex min-w-0 items-center gap-2 text-[#1C4425]">
                <Megaphone className="size-5 shrink-0 text-[#D64215]" aria-hidden="true" />
                <span>Latest Announcements</span>
              </CardTitle>
              <Link
                href="/member/announcements"
                className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap text-sm font-semibold text-[#B8350E] hover:underline"
              >
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {!announcements || announcements.length === 0 ? (
              <EmptyState
                title="No announcements yet"
                description="Official notices and community updates will appear here."
              />
            ) : (
              <ul className="space-y-3">
                {announcements.map((item) => (
                  <li
                    key={item.id}
                    className="min-w-0 space-y-1.5 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/65 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          item.priority === "urgent"
                            ? "danger"
                            : item.priority === "important"
                              ? "gold"
                              : "neutral"
                        }
                      >
                        {item.priority}
                      </Badge>
                      <Badge variant="neutral">{item.audience}</Badge>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#1C4425] break-words">
                      {item.title}
                    </h3>
                    {item.excerpt && (
                      <p className="font-sans text-xs leading-relaxed text-muted line-clamp-2">
                        {item.excerpt}
                      </p>
                    )}
                    <p className="text-xs font-medium text-muted">
                      {formatDate(item.published_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[#DCE7D8] bg-white">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex min-w-0 items-center gap-2 text-[#1C4425]">
                <Briefcase className="size-5 shrink-0 text-[#1C4425]" aria-hidden="true" />
                <span>Upcoming Events</span>
              </CardTitle>
              <Link
                href="/member/events"
                className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap text-sm font-semibold text-[#B8350E] hover:underline"
              >
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {!upcomingEvents || upcomingEvents.length === 0 ? (
              <EmptyState
                title="No upcoming events"
                description="Upcoming association meetings, cleanups, and workshops will appear here."
              />
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="min-w-0 space-y-1.5 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/65 p-4"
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
                    <h3 className="font-display text-base font-bold text-[#1C4425] break-words">
                      {ev.title}
                    </h3>
                    <p className="text-xs font-medium text-muted break-words">
                      {formatDateTime(ev.start_at, { timeTbd: ev.time_tbd })}
                      {" · "}
                      {ev.venue_tbd
                        ? "Venue unconfirmed"
                        : ev.venue || "Trademore Estate, Ubani, Umuahia"}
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
