import Link from "next/link";
import {
  ArrowRight,
  Clock,
  History,
  ShieldCheck,
} from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { activatePendingMembershipAction } from "@/app/join/actions";
import { DigitalCard } from "@/components/membership/DigitalCard";
import { ClarificationResponseForm } from "@/components/member/ClarificationResponseForm";
import {
  Badge,
  Breadcrumbs,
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
} from "@/components/ui";

const ORANGE_CTA_CLASSES =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#D64215] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-[background-color,transform] duration-150 ease-out hover:bg-[#B8350E] active:bg-[#9E2E0C] motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C4425] select-none cursor-pointer";

export default async function MemberMembershipPage() {
  const ctx = await requireAuth("/member/membership");
  const supabase = await createClient();

  const [
    { data: latestApplication },
    { data: activeCard },
    { data: statusHistory },
    { data: privateDetails },
    { data: activeStreets },
  ] = await Promise.all([
    supabase
      .from("membership_applications")
      .select("*")
      .eq("user_id", ctx.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("membership_cards")
      .select("*")
      .eq("user_id", ctx.user.id)
      .eq("status", "active")
      .order("issued_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("membership_status_history")
      .select("*")
      .eq("user_id", ctx.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("member_private_details")
      .select("phone, street_name, house_number")
      .eq("user_id", ctx.user.id)
      .maybeSingle(),
    supabase
      .from("estate_streets")
      .select("id, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const membershipStatus = ctx.profile?.membership_status ?? "visitor";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const verificationUrl = activeCard
    ? `${siteUrl}/verify/${activeCard.verification_token}`
    : null;

  const needsClarification =
    membershipStatus === "clarification_requested" ||
    latestApplication?.status === "clarification_requested";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-4">
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Membership & Card" },
          ]}
        />

        <div className="relative overflow-hidden rounded-3xl bg-[#1C4425] p-5 text-white shadow-sm sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 size-52 rounded-full bg-[#93D35C]/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/3 size-44 rounded-full bg-[#D64215]/20 blur-2xl"
          />

          <div className="relative min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <StickerBadge variant="lime" tilt="left">
                Verified Identity
              </StickerBadge>
              <StatusBadge status={membershipStatus} />
              {ctx.profile?.membership_number && (
                <Badge
                  variant="neutral"
                  className="border-white/20 bg-white/15 font-mono text-white"
                >
                  {ctx.profile.membership_number}
                </Badge>
              )}
            </div>

            <div className="flex items-start gap-2">
              <h1 className="min-w-0 break-words font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Membership &amp; Digital Card
              </h1>
              <SparkAccent color="yellow" className="-mt-1 size-6 shrink-0" />
            </div>

            <p className="max-w-2xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
              View your active TPYA membership record, status timeline, and
              QR-verifiable Digital ID Card.
            </p>
          </div>
        </div>
      </header>

      {/* Application Status Tracker */}
      <Card className="rounded-2xl border-[#DCE7D8] bg-white">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex min-w-0 items-center gap-2 text-[#1C4425]">
              <ShieldCheck className="size-5 shrink-0 text-[#D64215]" aria-hidden="true" />
              <span>Application Status Tracker</span>
            </CardTitle>
            {ctx.profile?.membership_number && (
              <Badge
                variant="gold"
                className="border-[#FEB835] bg-[#FFF4D6] font-mono text-[#6D4E0E]"
              >
                {ctx.profile.membership_number}
              </Badge>
            )}
          </div>
          <CardDescription>
            Current verification stage for your Trademore Estate, Ubani, Umuahia youth
            membership.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/75 p-4 sm:grid-cols-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Current Status
              </p>
              <div className="mt-1.5">
                <StatusBadge status={membershipStatus} />
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Application Stage
              </p>
              <div className="mt-1.5">
                {latestApplication ? (
                  <StatusBadge status={latestApplication.status} />
                ) : (
                  <span className="text-sm font-medium text-muted">
                    Not yet submitted
                  </span>
                )}
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Last Submitted
              </p>
              <p className="mt-1.5 text-sm font-semibold text-[#1C4425] break-words">
                {latestApplication?.submitted_at
                  ? formatDateTime(latestApplication.submitted_at)
                  : "—"}
              </p>
            </div>
          </div>

          {latestApplication?.reviewer_notes && (
            <ToastBanner
              variant="info"
              title="Reviewer Note"
              message={latestApplication.reviewer_notes}
            />
          )}

          {latestApplication?.rejection_reason && (
            <ToastBanner
              variant="error"
              title="Application Not Approved"
              message={latestApplication.rejection_reason}
            />
          )}

          {!latestApplication &&
            (membershipStatus === "visitor" || membershipStatus === "applicant") && (
              <div className="flex flex-col gap-3 rounded-2xl border border-[#F2C7B8] bg-[#FFF4EE] p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-sans text-sm font-medium text-[#1C4425]">
                  Complete your Trademore Estate youth profile to instantly activate
                  your TPYA membership number and Digital ID Card.
                </p>
                <Link href="/join" className={`${ORANGE_CTA_CLASSES} shrink-0`}>
                  <span>Complete Registration</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            )}

          {membershipStatus === "pending_review" && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#b7dfc2] bg-[#e8f5ec] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-sans text-sm font-medium text-[#14532d]">
                Membership activation is now automatic — click to activate your TPYA
                membership number and QR Digital ID Card immediately.
              </p>
              <form action={activatePendingMembershipAction} className="shrink-0">
                <button type="submit" className={ORANGE_CTA_CLASSES}>
                  <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                  <span>Activate Membership Now</span>
                </button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Clarification Response Form */}
      {needsClarification && latestApplication && (
        <Card
          id="clarification"
          className="rounded-2xl border-[#FEB835] bg-[#FFFDF7]"
        >
          <CardHeader>
            <CardTitle className="text-[#1C4425]">
              Clarification Requested
            </CardTitle>
            <CardDescription>
              {latestApplication.clarification_request_note ||
                "Please provide additional details requested by the membership reviewer."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ClarificationResponseForm
              applicationId={latestApplication.id}
              initialPhone={privateDetails?.phone}
              initialStreetName={privateDetails?.street_name}
              initialHouseNumber={privateDetails?.house_number}
              streets={activeStreets ?? []}
            />
          </CardContent>
        </Card>
      )}

      {/* Live Digital Membership Card */}
      {ctx.isVerifiedMember && activeCard && verificationUrl ? (
        <section aria-labelledby="live-digital-card-heading" className="space-y-3">
          <h2
            id="live-digital-card-heading"
            className="font-display text-xl font-bold text-[#1C4425]"
          >
            Official Digital Membership Card
          </h2>
          <DigitalCard
            fullName={ctx.profile?.full_name || "Verified Member"}
            membershipNumber={activeCard.membership_number}
            status={ctx.profile?.membership_status || "verified"}
            issuedAt={activeCard.issued_at}
            verificationUrl={verificationUrl}
            avatarUrl={ctx.profile?.avatar_url}
          />
        </section>
      ) : (
        <Card className="rounded-2xl border-[#DCE7D8] bg-white">
          <CardHeader>
            <CardTitle className="text-[#1C4425]">Digital Membership Card</CardTitle>
            <CardDescription>
              Your QR-verifiable Digital ID Card is issued automatically upon
              completing your membership registration.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={<Clock className="size-6" />}
              title={
                membershipStatus === "pending_review"
                  ? "Ready to Activate"
                  : "Card Not Yet Issued"
              }
              description={
                membershipStatus === "pending_review"
                  ? "Use the Activate Membership Now button above to generate your official TPYA membership number and QR Digital Card right away."
                  : "Complete your registration profile to immediately receive your official TPYA membership number and QR pass."
              }
            />
          </CardContent>
        </Card>
      )}

      {/* Membership Status History Timeline */}
      <Card className="rounded-2xl border-[#DCE7D8] bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#1C4425]">
            <History className="size-5 shrink-0 text-[#1C4425]" aria-hidden="true" />
            <span>Membership Status History</span>
          </CardTitle>
          <CardDescription>
            Audit log of transitions on your membership record.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!statusHistory || statusHistory.length === 0 ? (
            <EmptyState
              title="No status transitions recorded yet"
              description="Status changes made during review or verification will appear chronologically here."
            />
          ) : (
            <ol className="space-y-3">
              {statusHistory.map((entry) => (
                <li
                  key={entry.id}
                  className="min-w-0 space-y-1.5 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/65 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {entry.from_status && (
                        <>
                          <StatusBadge status={entry.from_status} />
                          <span
                            className="text-xs font-bold text-[#B8350E]"
                            aria-hidden="true"
                          >
                            &rarr;
                          </span>
                        </>
                      )}
                      <StatusBadge status={entry.to_status} />
                    </div>
                    <span className="text-xs font-medium text-muted">
                      {formatDateTime(entry.created_at)}
                    </span>
                  </div>
                  {entry.reason && (
                    <p className="text-sm leading-relaxed text-[#1C4425] break-words">
                      {entry.reason}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
