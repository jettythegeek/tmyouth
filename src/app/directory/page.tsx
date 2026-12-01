import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Briefcase,
  ExternalLink,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading, RevealGroup } from "@/components/animate-ui";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  Input,
  Select,
  SparkAccent,
  StickerBadge,
  buttonStyles,
} from "@/components/ui";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { ACADEMIC_LEVEL_LABELS } from "@/lib/format";
import { stripPrivateProfileFields } from "@/lib/privacy";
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

  // NEVER query member_private_details; select strictly directory-safe public columns
  const [{ data: rawProfiles }, { data: memberSkills }, { data: allSkills }] =
    await Promise.all([
      supabase
        .from("member_profiles")
        .select(
          "id, full_name, username, academic_level, social_link, avatar_url, occupation, employment_status, industry, education_qualification, bio, interests, committee_interests, owns_business, directory_opt_in, membership_status",
        )
        .eq("directory_opt_in", true)
        .eq("membership_status", "verified")
        .order("full_name", { ascending: true }),
      supabase
        .from("member_skills")
        .select("user_id, skill_id, skills (id, name, category)"),
      supabase
        .from("skills")
        .select("id, name, category")
        .order("name", { ascending: true }),
    ]);

  const safeProfiles = (rawProfiles ?? []).map((row) =>
    stripPrivateProfileFields(row),
  );

  const skillsByUser = new Map<string, { id: string; name: string }[]>();
  for (const ms of memberSkills ?? []) {
    if (!ms.skills) continue;
    const list = skillsByUser.get(ms.user_id) ?? [];
    list.push({ id: ms.skills.id, name: ms.skills.name });
    skillsByUser.set(ms.user_id, list);
  }

  const industries = Array.from(
    new Set(
      safeProfiles
        .map((p) => p.industry?.trim())
        .filter((v): v is string => Boolean(v)),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const filtered = safeProfiles.filter((member) => {
    const userSkills = skillsByUser.get(member.id) ?? [];
    if (industryFilter && member.industry !== industryFilter) return false;
    if (skillFilter && !userSkills.some((s) => s.id === skillFilter)) {
      return false;
    }
    if (q) {
      const haystack = [
        member.full_name,
        member.username,
        member.occupation,
        member.industry,
        member.bio,
        ...userSkills.map((s) => s.name),
        ...(member.interests ?? []),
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
                  {safeProfiles.length}{" "}
                  {safeProfiles.length === 1 ? "Member" : "Members"} Listed
                </Badge>
                <SparkAccent color="yellow" className="size-5" />
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                <AnimatedHeading text="Member Directory" />
              </h1>
              <p className="text-base leading-relaxed text-white/85">
                Meet verified youth professionals, creatives, artisans, and
                entrepreneurs across Trademore Estate, Ubani, Umuahia who have
                opted in to the TPYA public directory.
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
                    ...(allSkills ?? []).map((s) => ({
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
                  of {safeProfiles.length} opted-in verified{" "}
                  {safeProfiles.length === 1 ? "member" : "members"}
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
                {filtered.map((member) => {
                  const userSkills = skillsByUser.get(member.id) ?? [];
                  const initials = (member.full_name || "TM")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? "")
                    .join("");

                  return (
                    <Card
                      key={member.id}
                      interactive
                      className="flex h-full flex-col rounded-2xl border-[#1C4425]/12 bg-white"
                    >
                      <CardHeader>
                        <div className="flex items-start gap-3">
                          <div className="flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7] text-sm font-bold text-[#1C4425]">
                            {member.avatar_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={member.avatar_url}
                                alt={member.full_name || "TPYA Member"}
                                className="size-full object-cover"
                              />
                            ) : (
                              initials || "TM"
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <CardTitle className="truncate text-base text-[#1C4425]">
                                {member.full_name || "TPYA Member"}
                              </CardTitle>
                              <ShieldCheck
                                className="size-4 shrink-0 text-[#1C4425]"
                                aria-label="Verified TPYA member"
                              />
                            </div>
                            {member.username ? (
                              <p className="truncate text-xs font-medium text-muted">
                                @{member.username}
                              </p>
                            ) : null}
                            <CardDescription className="line-clamp-2 text-xs">
                              {member.occupation || "Verified Member"}
                              {member.academic_level
                                ? ` · ${ACADEMIC_LEVEL_LABELS[member.academic_level] ?? member.academic_level}`
                                : ""}
                              {member.industry ? ` · ${member.industry}` : ""}
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="flex flex-1 flex-col justify-between gap-3">
                        <div className="space-y-3">
                          {member.bio && (
                            <p className="line-clamp-3 text-sm leading-relaxed text-ink/90">
                              {member.bio}
                            </p>
                          )}

                          {userSkills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {userSkills.map((skill) => (
                                <Badge key={skill.id} variant="neutral">
                                  {skill.name}
                                </Badge>
                              ))}
                            </div>
                          )}

                          {member.interests && member.interests.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {member.interests.slice(0, 4).map((interest) => (
                                <span
                                  key={interest}
                                  className="inline-flex items-center rounded-full bg-[#F1F8E7] px-2.5 py-0.5 text-[11px] font-medium text-[#1C4425]"
                                >
                                  {interest}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-muted">
                          {member.owns_business && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-canvas px-2.5 py-1 font-medium text-ink">
                              <Briefcase
                                className="size-3.5 text-forest"
                                aria-hidden="true"
                              />
                              <span>Business Owner</span>
                            </span>
                          )}
                          {member.social_link &&
                            /^https?:\/\//i.test(member.social_link) && (
                              <a
                                href={member.social_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/25 bg-surface px-3 py-1.5 font-semibold text-forest hover:bg-soft hover:underline"
                              >
                                <ExternalLink
                                  className="size-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Profile Link</span>
                              </a>
                            )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </RevealGroup>
            </div>
          )}

          {/* NDPA Privacy Notice */}
          <div className="rounded-2xl border border-[#DCE8CB] bg-white/80 px-4 py-3 text-xs leading-relaxed text-[#385147] sm:px-5 sm:text-sm">
            <strong className="text-[#1C4425]">NDPA Privacy Protection:</strong>{" "}
            Only verified TPYA members who explicitly opted in appear in this
            directory. Private phone numbers, email addresses, and estate street
            or house numbers are never exposed publicly.
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
