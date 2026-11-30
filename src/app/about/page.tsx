import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  Eye,
  History,
  ShieldCheck,
  Target,
  Users,
} from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading, Reveal, RevealGroup } from "@/components/animate-ui";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SparkAccent,
  StickerBadge,
  buttonStyles,
} from "@/components/ui";
import { formatDate, formatNgn } from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { getSiteSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about the Trademore Progressive Youth Association (TPYA) in Trademore Estate, Ubani, Umuahia, Abia State: mission, vision, values, leadership, and eligibility.",
};

const PROPOSED_OBJECTIVES = [
  "Unite young residents across all phases and streets of Trademore Estate, Ubani, Umuahia under an inclusive civic association.",
  "Provide confidential welfare support and peer solidarity for members facing personal or household challenges.",
  "Connect Trademore youth to verified jobs, internships, scholarships, grants, and practical vocational training.",
  "Promote youth-owned businesses, artisans, and service providers through a trusted estate marketplace.",
  "Serve as a constructive, accountable youth voice in Trademore Estate community development, sanitation, and security initiatives.",
] as const;

const CORE_VALUES = [
  {
    name: "Unity",
    detail: "Respecting diversity and strengthening neighbourhood solidarity.",
    tint: "bg-[#E5F0D5] border-[#1C4425]/12",
  },
  {
    name: "Welfare",
    detail: "Prioritising dignity, confidentiality, and practical care.",
    tint: "bg-[#FFF1EB] border-[#D64215]/15",
  },
  {
    name: "Empowerment",
    detail: "Equipping young people with skills, networks, and opportunities.",
    tint: "bg-[#FEF6E0] border-[#FEB835]/30",
  },
  {
    name: "Representation",
    detail: "Advocating constructively for youth priorities in estate affairs.",
    tint: "bg-[#E5F0D5] border-[#1C4425]/12",
  },
  {
    name: "Economic Advancement",
    detail: "Backing youth entrepreneurship and local patronage.",
    tint: "bg-[#FFF1EB] border-[#D64215]/15",
  },
  {
    name: "Accountability",
    detail: "Maintaining transparent records, roles, and stewardship.",
    tint: "bg-[#FEF6E0] border-[#FEB835]/30",
  },
  {
    name: "Community Development",
    detail:
      "Contributing actively to a cleaner, safer, vibrant Trademore Estate.",
    tint: "bg-[#E5F0D5] border-[#1C4425]/12",
  },
] as const;

const PROPOSED_COMMITTEES = [
  {
    name: "Welfare & Community Care",
    mandate:
      "Coordinates confidential member support, bereavement/emergency outreach, and neighbourhood wellbeing.",
  },
  {
    name: "Education, Skills & Opportunities",
    mandate:
      "Curates scholarships, career clinics, mentorship sessions, and vocational empowerment workshops.",
  },
  {
    name: "Enterprise & Marketplace",
    mandate:
      "Supports youth-owned businesses, trade standards, and estate entrepreneurship showcases.",
  },
  {
    name: "Sports, Social & Estate Outreach",
    mandate:
      "Organises estate sanitation days, youth tournaments, and community-building social events.",
  },
] as const;

export default async function AboutPage() {
  const supabase = await createClient();

  const [shellData, settings, officersRes] = await Promise.all([
    getPublicShellData(),
    getSiteSettings(),
    supabase
      .from("officer_terms")
      .select(
        "id, full_name, position_title, biography, photo_url, term_start, term_end, is_current, is_past",
      )
      .eq("is_published", true)
      .order("term_start", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: true }),
  ]);

  const publishedOfficers = officersRes.data ?? [];
  const currentOfficers = publishedOfficers.filter((o) => o.is_current);
  const pastOfficers = publishedOfficers.filter(
    (o) => o.is_past && !o.is_current,
  );
  const rules = settings.governance_rules;

  return (
    <PublicShell {...shellData}>
      {/* Color-Blocked Forest Green App Header */}
      <section className="relative overflow-hidden bg-[#1C4425] py-12 text-white sm:py-16 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#D64215]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-8 h-64 w-64 rounded-full bg-[#93D35C]/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="min-w-0 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <StickerBadge variant="yellow" tilt="left">
                  Trademore Estate · Ubani, Umuahia
                </StickerBadge>
                <SparkAccent color="lime" className="size-6" />
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                <AnimatedHeading text="About Trademore Progressive Youth Association" />
              </h1>

              <p className="text-base leading-relaxed text-white/85 sm:text-lg">
                Connecting, empowering, and advancing the interests of young
                people in Trademore Estate, Ubani, Umuahia, Abia State through
                civic unity, confidential welfare, career growth, and youth
                enterprise.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <Link
                  href="/join"
                  className={buttonStyles({
                    variant: "orange",
                    size: "lg",
                    pill: true,
                    className:
                      "w-full !bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] px-6 sm:w-auto",
                  })}
                >
                  <span>Become a member</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  href="/constitution"
                  className={buttonStyles({
                    variant: "lime",
                    size: "lg",
                    pill: true,
                    className:
                      "w-full !bg-[#93D35C] !text-[#1C4425] hover:!bg-[#82C44B] px-6 sm:w-auto",
                  })}
                >
                  <span>Read constitution</span>
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border-2 border-white/15 bg-[#14331B] shadow-xl">
                <Image
                  src="/photos/who-we-are.jpg"
                  alt="Trademore Estate, Ubani, Umuahia youth collaborating together"
                  fill
                  preload
                  fetchPriority="high"
                  sizes="(min-width: 1024px) 46vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="pointer-events-none absolute -bottom-3 right-4">
                <StickerBadge
                  variant="orange"
                  tilt="right"
                  className="bg-[#D64215] text-white shadow-md"
                >
                  Abia State Youth
                </StickerBadge>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-[#F1F8E7] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-16 px-4 sm:px-6">
          {/* Mission & Vision */}
          <section
            aria-labelledby="mission-vision-heading"
            className="space-y-6"
          >
            <div className="space-y-2">
              <StickerBadge variant="lime" tilt="left">
                Purpose &amp; Direction
              </StickerBadge>
              <h2
                id="mission-vision-heading"
                className="font-display text-2xl font-bold tracking-tight text-[#1C4425] sm:text-4xl"
              >
                Mission &amp; Vision
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <RevealGroup holdDelay={70}>
                <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3 font-display text-xl font-bold text-[#1C4425]">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1EB] text-[#D64215]">
                        <Target className="size-5" aria-hidden="true" />
                      </span>
                      <span>Our Mission</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-[#385147] sm:text-base">
                      To unite young residents of Trademore Estate, Ubani, Umuahia
                      into a progressive, accountable community that expands
                      access to career and business opportunities, safeguards
                      member welfare, and contributes constructively to estate
                      development.
                    </p>
                  </CardContent>
                </Card>

                <Card className="rounded-3xl border-[#1C4425]/12 bg-[#E5F0D5]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3 font-display text-xl font-bold text-[#1C4425]">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#1C4425] text-[#93D35C]">
                        <Eye className="size-5" aria-hidden="true" />
                      </span>
                      <span>Our Vision</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-[#1C4425]/90 sm:text-base">
                      A connected, self-reliant, and civic-minded generation of
                      Trademore Estate youth thriving professionally, supporting
                      one another, and shaping a model residential community in
                      Umuahia, Abia State.
                    </p>
                  </CardContent>
                </Card>
              </RevealGroup>
            </div>
          </section>

          {/* Objectives & Seven Core Pillars / Values */}
          <section
            aria-labelledby="objectives-values-heading"
            className="grid gap-8 lg:grid-cols-2"
          >
            <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2.5 font-display text-xl font-bold text-[#1C4425]">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF6E0] text-[#1C4425]">
                    <Compass className="size-5" aria-hidden="true" />
                  </span>
                  <span id="objectives-values-heading">Key Objectives</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3.5 text-sm leading-relaxed text-[#385147] sm:text-base">
                  {PROPOSED_OBJECTIVES.map((obj) => (
                    <li key={obj} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-1 size-4 shrink-0 text-[#D64215]"
                        aria-hidden="true"
                      />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2.5 font-display text-xl font-bold text-[#1C4425]">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F0D5] text-[#1C4425]">
                    <ShieldCheck className="size-5" aria-hidden="true" />
                  </span>
                  <span>Seven Core Pillars &amp; Values</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-3 sm:grid-cols-2">
                  <RevealGroup holdDelay={45}>
                    {CORE_VALUES.map((val) => (
                      <li
                        key={val.name}
                        className={[
                          "rounded-2xl border p-3.5 transition-transform duration-200 motion-safe:hover:-translate-y-0.5",
                          val.tint,
                        ].join(" ")}
                      >
                        <p className="font-display text-sm font-bold text-[#1C4425]">
                          {val.name}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#385147]">
                          {val.detail}
                        </p>
                      </li>
                    ))}
                  </RevealGroup>
                </ul>
              </CardContent>
            </Card>
          </section>

          {/* Current Executive Committee */}
          <section
            id="leadership"
            aria-labelledby="exec-heading"
            className="space-y-6"
          >
            <div className="space-y-2">
              <StickerBadge
                variant="orange"
                tilt="left"
                className="bg-[#D64215] text-white"
              >
                Governance
              </StickerBadge>
              <h2
                id="exec-heading"
                className="font-display text-2xl font-bold tracking-tight text-[#1C4425] sm:text-3xl"
              >
                Current Executive Committee
              </h2>
              <p className="text-sm text-[#385147]">
                Official leadership directory confirmed and published by TPYA.
              </p>
            </div>

            {currentOfficers.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <RevealGroup holdDelay={55}>
                  {currentOfficers.map((officer) => (
                    <Card
                      key={officer.id}
                      interactive
                      className="rounded-3xl border-[#1C4425]/12 bg-white"
                    >
                      <CardContent className="space-y-3 pt-5">
                        <div className="flex items-center gap-3">
                          <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E5F0D5] font-display text-sm font-bold text-[#1C4425]">
                            {officer.photo_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={officer.photo_url}
                                alt={officer.full_name}
                                className="size-full object-cover"
                              />
                            ) : (
                              <span aria-hidden="true">
                                {officer.full_name
                                  .split(/\s+/)
                                  .filter(Boolean)
                                  .slice(0, 2)
                                  .map((p) => p[0]?.toUpperCase() ?? "")
                                  .join("")}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-display text-base font-bold text-[#1C4425]">
                              {officer.full_name}
                            </h3>
                            <p className="text-sm font-medium text-[#D64215]">
                              {officer.position_title}
                            </p>
                          </div>
                        </div>
                        {officer.biography && (
                          <p className="text-sm leading-relaxed text-[#385147]">
                            {officer.biography}
                          </p>
                        )}
                        {officer.term_start && (
                          <p className="text-xs text-[#4A6158]">
                            Term started: {formatDate(officer.term_start)}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </RevealGroup>
              </div>
            ) : (
              <Reveal>
                <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
                <CardContent className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[200px_1fr]">
                  <div className="relative mx-auto aspect-[4/3] w-full max-w-[200px] overflow-hidden rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7]">
                    <Image
                      src="/illustrations/empty-governance.jpg"
                      alt="Illustration representing TPYA executive leadership directory"
                      fill
                      loading="lazy"
                      sizes="200px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-2">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#D64215]">
                      <Users className="size-4" aria-hidden="true" />
                      <span>Directory Pending Confirmation</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#1C4425]">
                      Executive Committee Directory
                    </h3>
                    <p className="text-sm leading-relaxed text-[#385147]">
                      Official officer names, portfolios, and term records are
                      published here by the TPYA Secretariat once confirmed.
                    </p>
                  </div>
                </CardContent>
                </Card>
              </Reveal>
            )}
          </section>

          {/* Past Leadership */}
          <section
            aria-labelledby="past-leadership-heading"
            className="space-y-4"
          >
            <div className="space-y-1">
              <h2
                id="past-leadership-heading"
                className="font-display text-2xl font-bold tracking-tight text-[#1C4425]"
              >
                Past Leadership Archive
              </h2>
              <p className="text-sm text-[#4A6158]">
                Historical record of past executive terms once documented by the
                Secretariat.
              </p>
            </div>

            {pastOfficers.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pastOfficers.map((officer) => (
                  <Card
                    key={officer.id}
                    className="rounded-3xl border-[#1C4425]/12 bg-white"
                  >
                    <CardContent className="space-y-2 pt-5">
                      <h3 className="font-display text-base font-bold text-[#1C4425]">
                        {officer.full_name}
                      </h3>
                      <p className="text-sm font-medium text-[#4A6158]">
                        {officer.position_title}
                      </p>
                      <p className="text-xs text-[#4A6158]">
                        {officer.term_start
                          ? `${formatDate(officer.term_start)} – ${formatDate(officer.term_end, "Present")}`
                          : "Term dates archived"}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
                <CardContent className="flex items-start gap-3 p-5 text-sm text-[#385147]">
                  <History
                    className="mt-0.5 size-5 shrink-0 text-[#1C4425]"
                    aria-hidden="true"
                  />
                  <p>
                    No past executive term records have been published yet.
                    Historical officer records will appear here as TPYA
                    transitions between executive administrations.
                  </p>
                </CardContent>
              </Card>
            )}
          </section>

          {/* Committees & Achievements */}
          <section className="grid gap-8 lg:grid-cols-2">
            <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 font-display text-xl font-bold text-[#1C4425]">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F0D5] text-[#1C4425]">
                      <Building2 className="size-5" aria-hidden="true" />
                    </span>
                    <span>Committees Overview</span>
                  </CardTitle>
                  {settings.feature_flags.committees && (
                    <Badge variant="success">Active in Portal</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm leading-relaxed text-[#385147]">
                  Working committees drive day-to-day community execution.
                  Members can indicate committee interests during their
                  membership application.
                </p>
                <ul className="space-y-2.5">
                  {PROPOSED_COMMITTEES.map((committee) => (
                    <li
                      key={committee.name}
                      className="rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7]/75 p-3.5"
                    >
                      <p className="font-display text-sm font-bold text-[#1C4425]">
                        {committee.name}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#385147]">
                        {committee.mandate}
                      </p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-display text-xl font-bold text-[#1C4425]">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#D64215]">
                    <Award className="size-5" aria-hidden="true" />
                  </span>
                  <span>Achievements &amp; Milestones</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7]">
                  <Image
                    src="/illustrations/page-about.jpg"
                    alt="Illustration representing Trademore Estate youth milestones"
                    fill
                    loading="lazy"
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    className="object-cover"
                  />
                </div>

                <div className="rounded-2xl border border-[#1C4425]/10 bg-[#FFF7F2] p-4 text-sm leading-relaxed text-[#385147]">
                  <p className="font-semibold text-[#1C4425]">
                    Community Milestone Archive
                  </p>
                  <p className="mt-1">
                    Verified community achievements, completed estate projects,
                    and annual impact summaries are published here by the TPYA
                    Secretariat.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                  <Link
                    href="/constitution"
                    className={buttonStyles({
                      variant: "outline",
                      pill: true,
                      className: "w-full border-[#1C4425]/30 text-[#1C4425] sm:w-auto",
                    })}
                  >
                    View Constitution
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-[#D64215] underline-offset-4 hover:underline sm:justify-start"
                  >
                    <span>Contact Secretariat</span>
                    <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Membership Eligibility */}
          <section aria-labelledby="eligibility-heading">
            <Card className="rounded-3xl border-0 bg-[#1C4425] text-white">
              <CardHeader>
                <div className="space-y-2">
                  <StickerBadge variant="yellow" tilt="left">
                    Eligibility
                  </StickerBadge>
                  <CardTitle
                    id="eligibility-heading"
                    className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl"
                  >
                    Membership Eligibility
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <dl className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-white/75">
                      Age Bracket
                    </dt>
                    <dd className="mt-1 font-display text-xl font-bold text-white">
                      {rules.min_age} – {rules.max_age} years
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-white/75">
                      Residency Requirement
                    </dt>
                    <dd className="mt-1 font-display text-xl font-bold text-white">
                      {rules.residency_required
                        ? "Trademore Estate Resident"
                        : "Open / Affiliate"}
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-white/75">
                      Annual Membership Dues
                    </dt>
                    <dd className="mt-1 font-display text-xl font-bold text-white">
                      {rules.annual_dues_ngn !== null
                        ? formatNgn(rules.annual_dues_ngn)
                        : "Communicated upon approval"}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                  <Link
                    href="/join"
                    className={buttonStyles({
                      variant: "orange",
                      size: "lg",
                      pill: true,
                      className:
                        "w-full !bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] px-6 sm:w-auto",
                    })}
                  >
                    <span>Apply for membership</span>
                    <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/privacy"
                    className="inline-flex min-h-11 items-center justify-center text-sm font-medium text-white/90 underline underline-offset-4 hover:text-white sm:justify-start"
                  >
                    Read NDPA Privacy Notice
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </PublicShell>
  );
}
