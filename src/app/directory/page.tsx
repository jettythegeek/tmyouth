import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Search, ShieldCheck, UserPlus, Users } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading, RevealGroup } from "@/components/animate-ui";
import { MemberDirectoryCard } from "@/components/directory/MemberDirectoryCard";
import {
  Badge,
  Button,
  EmptyState,
  FeatureGateNotice,
  Input,
  Select,
  SparkAccent,
  StickerBadge,
  buttonStyles,
} from "@/components/ui";
import { loadMemberDirectoryData } from "@/lib/directory";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getPublicShellData } from "@/lib/public-shell-props";
import { getSiteSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Member Directory",
  description:
    "Discover verified Trademore Progressive Youth Association (TPYA) professionals, creatives, entrepreneurs, and artisans in Trademore Estate, Ubani, Umuahia.",
};

interface PublicDirectoryPageProps {
  searchParams: Promise<{ q?: string; industry?: string; skill?: string }>;
}

export default async function PublicDirectoryPage({
  searchParams,
}: PublicDirectoryPageProps) {
  const [params, shellData, settings, supabase] = await Promise.all([
    searchParams,
    getPublicShellData(),
    getSiteSettings(),
    createClient(),
  ]);

  if (!isFeatureEnabled(settings.feature_flags, "committees")) {
    return (
      <PublicShell {...shellData}>
        <section className="relative overflow-hidden bg-[#1C4425] py-10 text-white sm:py-14">
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-3">
              <StickerBadge variant="lime" tilt="left">
                Verified Community
              </StickerBadge>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                <AnimatedHeading text="Member Directory" />
              </h1>
              <p className="text-base leading-relaxed text-white/85">
                Opt-in professional directory of verified Trademore Progressive
                Youth Association members.
              </p>
            </div>
          </div>
        </section>

        <div className="bg-[#F1F8E7] py-10 sm:py-14">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <FeatureGateNotice
              title="Member Directory Is Currently Paused"
              description="TPYA leadership has temporarily paused the Committees & Directory module in Settings."
              phaseLabel="Community Directory"
              statusLabel="Paused by Admin"
              action={
                <Link
                  href="/"
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  Return Home
                </Link>
              }
            />
          </div>
        </div>
      </PublicShell>
    );
  }

  const q = params.q?.trim().toLowerCase() || "";
  const industryFilter = params.industry?.trim() || "";
  const skillFilter = params.skill?.trim() || "";

  const { members, allSkills, industries } = await loadMemberDirectoryData(
    supabase,
    { isAuthenticated: Boolean(shellData.user) },
  );

  const filtered = members.filter((member) => {
    if (industryFilter && member.industry !== industryFilter) return false;
    if (skillFilter && !member.skills.some((s) => s.id === skillFilter)) {
      return false;
    }
    if (q) {
      const haystack = [
        member.full_name,
        member.username,
        member.occupation,
        member.industry,
        member.bio,
        member.officerTitle,
        ...member.skills.map((s) => s.name),
        ...member.interests,
        ...member.committee_interests,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const hasFilters = Boolean(q || industryFilter || skillFilter);

  return (
    <PublicShell {...shellData}>
      {/* Forest Green Hero Header */}
      <section className="relative overflow-hidden bg-[#1C4425] py-10 text-white sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-4 h-64 w-64 rounded-full bg-[#93D35C]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-8 h-56 w-56 rounded-full bg-[#D64215]/20 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <StickerBadge variant="lime" tilt="left">
                  Verified Community
                </StickerBadge>
                <Badge
                  variant="neutral"
                  className="border-white/20 bg-white/12 text-white"
                >
                  {members.length}{" "}
                  {members.length === 1 ? "Member" : "Members"} Listed
                </Badge>
                <SparkAccent color="yellow" className="size-5" />
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                <AnimatedHeading text="Member Directory" />
              </h1>
              <p className="text-base leading-relaxed text-white/85">
                Meet verified youth professionals, creatives, artisans, and
                entrepreneurs across Trademore Estate, Ubani, Umuahia. Click any
                member to view their full profile, skills, businesses, and
                offerings.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {shellData.user ? (
                  <Link
                    href="/member/settings"
                    className={buttonStyles({
                      variant: "orange",
                      size: "sm",
                      pill: true,
                    })}
                  >
                    <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                    <span>Manage My Directory Privacy</span>
                  </Link>
                ) : (
                  <Link
                    href="/join"
                    className={buttonStyles({
                      variant: "orange",
                      size: "sm",
                      pill: true,
                    })}
                  >
                    <UserPlus className="size-4 shrink-0" aria-hidden="true" />
                    <span>Join TPYA to Be Listed</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="relative hidden size-28 shrink-0 overflow-hidden rounded-3xl border-2 border-white/15 bg-[#F1F8E7] shadow-lg sm:block">
              <Image
                src="/illustrations/hub-membership.jpg"
                alt=""
                fill
                sizes="112px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="bg-[#F1F8E7] py-10 sm:py-14">
        <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
          {/* Search & Filter Landmark */}
          <search className="rounded-3xl border border-[#1C4425]/12 bg-white p-4 shadow-xs sm:p-5">
            <form
              action="/directory"
              method="get"
              aria-label="Filter member directory"
              className="grid grid-cols-1 gap-3 sm:grid-cols-4"
            >
              <div className="relative sm:col-span-2">
                <label htmlFor="directory-q" className="sr-only">
                  Search members by name, occupation, skill, or interest
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <Input
                  id="directory-q"
                  name="q"
                  type="search"
                  defaultValue={params.q ?? ""}
                  placeholder="Search name, occupation, skill, interest..."
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                  className="pl-10"
                />
              </div>
              <div>
                <label htmlFor="directory-industry" className="sr-only">
                  Filter by industry
                </label>
                <Select
                  id="directory-industry"
                  name="industry"
                  defaultValue={industryFilter}
                  options={[
                    { value: "", label: "All Industries" },
                    ...industries.map((ind) => ({ value: ind, label: ind })),
                  ]}
                />
              </div>
              <div>
                <label htmlFor="directory-skill" className="sr-only">
                  Filter by skill
                </label>
                <Select
                  id="directory-skill"
                  name="skill"
                  defaultValue={skillFilter}
                  options={[
                    { value: "", label: "All Skills" },
                    ...allSkills.map((s) => ({
                      value: s.id,
                      label: s.name,
                    })),
                  ]}
                />
              </div>
              <div className="flex flex-col gap-2.5 sm:col-span-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button type="submit" size="sm" className="w-full sm:w-auto">
                    Search Directory
                  </Button>
                  {hasFilters && (
                    <Link
                      href="/directory"
                      className={buttonStyles({
                        variant: "ghost",
                        size: "sm",
                        className: "w-full sm:w-auto",
                      })}
                    >
                      Reset Filters
                    </Link>
                  )}
                </div>
                <p className="text-xs text-muted">
                  Showing{" "}
                  <strong className="font-semibold text-ink">
                    {filtered.length}
                  </strong>{" "}
                  of {members.length} opted-in verified{" "}
                  {members.length === 1 ? "member" : "members"}
                </p>
              </div>
            </form>
          </search>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Users className="size-6" />}
              title={
                hasFilters
                  ? "No matching members found"
                  : "No public directory profiles yet"
              }
              description={
                hasFilters
                  ? "Try clearing or broadening your search terms, industry, or skill filters."
                  : "Verified TPYA members who opt in to the directory will appear here."
              }
              action={
                hasFilters ? (
                  <Link
                    href="/directory"
                    className={buttonStyles({ variant: "outline", size: "sm" })}
                  >
                    View All Members
                  </Link>
                ) : (
                  <Link
                    href="/join"
                    className={buttonStyles({
                      variant: "orange",
                      size: "sm",
                      pill: true,
                    })}
                  >
                    Join TPYA
                  </Link>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <RevealGroup holdDelay={40}>
                {filtered.map((member) => (
                  <MemberDirectoryCard
                    key={member.id}
                    member={member}
                    basePath="/directory"
                  />
                ))}
              </RevealGroup>
            </div>
          )}
        </div>
      </div>
    </PublicShell>
  );
}
