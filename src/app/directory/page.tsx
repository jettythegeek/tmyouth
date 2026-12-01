import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, UserPlus, Users, X } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { MemberDirectoryCard } from "@/components/directory/MemberDirectoryCard";
import {
  EmptyState,
  FeatureGateNotice,
  SearchFilterBar,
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
        <section className="relative overflow-hidden bg-[#1C4425] py-5 text-white sm:py-12">
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2 sm:space-y-3">
              <div className="hidden sm:block">
                <StickerBadge variant="lime" tilt="left">
                  Verified Community
                </StickerBadge>
              </div>
              <h1 className="font-display text-xl font-extrabold tracking-tight text-white sm:text-4xl">
                Member Directory
              </h1>
              <p className="hidden text-base leading-relaxed text-white/85 sm:block">
                Opt-in professional directory of verified Trademore Progressive
                Youth Association members.
              </p>
            </div>
          </div>
        </section>

        <div className="bg-[#F1F8E7] py-8 sm:py-12">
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

  const filterSelects = [
    {
      name: "industry",
      label: "Industry",
      value: industryFilter,
      options: [
        { value: "", label: "All Industries" },
        ...industries.map((ind) => ({ value: ind, label: ind })),
      ],
    },
    {
      name: "skill",
      label: "Skill",
      value: skillFilter,
      options: [
        { value: "", label: "All Skills" },
        ...allSkills.map((s) => ({ value: s.id, label: s.name })),
      ],
    },
  ];

  return (
    <PublicShell {...shellData}>
      {/* Compact Mobile App Header / Desktop Hero */}
      <section className="relative overflow-hidden bg-[#1C4425] py-3.5 text-white sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-4 hidden h-64 w-64 rounded-full bg-[#93D35C]/20 blur-3xl sm:block"
        />
        <div className="relative mx-auto max-w-6xl px-3.5 sm:px-6">
          {/* Mobile 1-Row App Top Bar */}
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <h1 className="min-w-0 truncate font-display text-xl font-extrabold tracking-tight text-white">
              Member Directory
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <SearchFilterBar
                mode="trigger-only"
                triggerVariant="dark"
                action="/directory"
                title="Search Directory"
                searchValue={params.q ?? ""}
                searchPlaceholder="Name, occupation, skill..."
                searchLabel="Search members"
                selects={filterSelects}
                resetHref="/directory"
                submitLabel="Apply"
              />
              {shellData.user ? (
                <Link
                  href="/member/settings"
                  aria-label="Manage directory privacy"
                  className="inline-flex size-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-white"
                >
                  <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  href="/join"
                  aria-label="Join TPYA to be listed"
                  className="inline-flex size-11 items-center justify-center rounded-xl bg-[#D64215] text-white transition-colors hover:bg-[#B8350E] focus-visible:outline-white"
                >
                  <UserPlus className="size-5 shrink-0" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* Desktop Hero */}
          <div className="hidden sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="max-w-2xl space-y-3">
              <StickerBadge variant="lime" tilt="left">
                Verified Community
              </StickerBadge>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white lg:text-4xl">
                Member Directory
              </h1>
              <p className="text-base leading-relaxed text-white/85">
                Meet verified youth professionals, creatives, artisans, and
                entrepreneurs across Trademore Estate, Ubani, Umuahia.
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

            <div className="relative size-28 shrink-0 overflow-hidden rounded-3xl border-2 border-white/15 bg-[#F1F8E7] shadow-lg">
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

      <div className="bg-[#F1F8E7] py-4 sm:py-8">
        <div className="mx-auto max-w-6xl space-y-4 px-3.5 sm:space-y-6 sm:px-6">
          {/* Desktop Inline Search & Filter */}
          <SearchFilterBar
            mode="desktop-inline"
            action="/directory"
            title="Filter member directory"
            searchValue={params.q ?? ""}
            searchPlaceholder="Search name, occupation, skill, interest..."
            searchLabel="Search members by name, occupation, skill, or interest"
            selects={filterSelects}
            resetHref="/directory"
            submitLabel="Search"
          />

          {/* Mobile Active-Filter Chip */}
          {hasFilters && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE7D8] bg-white px-3 py-2 text-xs sm:hidden">
              <span className="truncate font-medium text-[#1C4425]">
                Filtered{[params.q?.trim() ? `"${params.q.trim()}"` : null, industryFilter || null, allSkills.find((s) => s.id === skillFilter)?.name || null].filter(Boolean).length > 0 ? `: ${[params.q?.trim() ? `"${params.q.trim()}"` : null, industryFilter || null, allSkills.find((s) => s.id === skillFilter)?.name || null].filter(Boolean).join(" · ")}` : ""}
              </span>
              <Link
                href="/directory"
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[#FFF1EB] px-2.5 font-semibold text-[#B5340E]"
              >
                <X className="size-3.5" aria-hidden="true" />
                <span>Reset</span>
              </Link>
            </div>
          )}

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
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((member) => (
                <MemberDirectoryCard
                  key={member.id}
                  member={member}
                  basePath="/directory"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </PublicShell>
  );
}
