import Link from "next/link";
import { ShieldCheck, Users, X } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { loadMemberDirectoryData } from "@/lib/directory";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { MemberDirectoryCard } from "@/components/directory/MemberDirectoryCard";
import {
  EmptyState,
  FeatureGateNotice,
  SearchFilterBar,
  buttonStyles,
} from "@/components/ui";

export default async function MemberDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; industry?: string; skill?: string }>;
}) {
  const ctx = await requireAuth("/member/directory");
  const params = await searchParams;

  if (!isFeatureEnabled(ctx.featureFlags, "committees")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Member Directory"
          description="Opt-in professional directory for verified Trademore Progressive Youth Association members."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Directory" },
          ]}
        />
        <FeatureGateNotice
          title="Member Directory Is Currently Paused"
          description="TPYA leadership has temporarily paused the Committees & Directory module in Settings."
          phaseLabel="Governance Module"
          statusLabel="Paused by Admin"
          action={
            <Link
              href="/member/dashboard"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Return to Dashboard
            </Link>
          }
        />
      </div>
    );
  }

  const canBrowseDirectory =
    ctx.isVerifiedMember || ctx.permissions.includes("members.read");

  if (!canBrowseDirectory) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Member Directory"
          description="Connect with verified Trademore youth professionals, creatives, and artisans."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Directory" },
          ]}
        />
        <EmptyState
          icon={<Users className="size-6" />}
          title="Verified Membership Required"
          description="To protect member privacy, only verified TPYA members can browse the opt-in member directory."
          action={
            <Link
              href="/member/membership"
              className={buttonStyles({ variant: "primary" })}
            >
              Check Membership Status
            </Link>
          }
        />
      </div>
    );
  }

  const supabase = await createClient();
  const q = params.q?.trim().toLowerCase() || "";
  const industryFilter = params.industry?.trim() || "";
  const skillFilter = params.skill?.trim() || "";

  const { members, allSkills, industries } = await loadMemberDirectoryData(
    supabase,
    { isAuthenticated: true },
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
    <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
      <MemberPageHeader
        title="Member Directory"
        description="Searchable opt-in professional directory of verified Trademore youth. Click any member to view their full profile and businesses."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Directory" },
        ]}
        actions={
          <>
            <SearchFilterBar
              mode="trigger-only"
              triggerClassName="sm:hidden"
              action="/member/directory"
              title="Search Directory"
              searchValue={params.q ?? ""}
              searchPlaceholder="Name, skill, role, interest..."
              searchLabel="Search member directory"
              selects={filterSelects}
              resetHref="/member/directory"
              submitLabel="Search"
            />
            <Link
              href="/member/settings"
              aria-label="Directory privacy settings"
              className={buttonStyles({
                variant: "outline",
                size: "sm",
                className: "px-2.5 sm:px-3.5",
              })}
            >
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Directory Privacy</span>
            </Link>
          </>
        }
      />

      <SearchFilterBar
        mode="desktop-inline"
        action="/member/directory"
        title="Filter member directory"
        searchValue={params.q ?? ""}
        searchPlaceholder="Search name, skill, role, interest..."
        searchLabel="Search member directory"
        selects={filterSelects}
        resetHref="/member/directory"
        submitLabel="Search"
      />

      {hasFilters && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs sm:hidden">
          <span className="truncate font-medium text-[#1C4425]">
            Filtered
            {[
              params.q?.trim() ? `"${params.q.trim()}"` : null,
              industryFilter || null,
              allSkills.find((s) => s.id === skillFilter)?.name || null,
            ]
              .filter(Boolean)
              .join(" · ")
              ? `: ${[
                  params.q?.trim() ? `"${params.q.trim()}"` : null,
                  industryFilter || null,
                  allSkills.find((s) => s.id === skillFilter)?.name || null,
                ]
                  .filter(Boolean)
                  .join(" · ")}`
              : ""}
          </span>
          <Link
            href="/member/directory"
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
          title="No matching directory members"
          description="Try broadening your search query, or opt in via Privacy & Settings to appear here."
          action={
            hasFilters ? (
              <Link
                href="/member/directory"
                className={buttonStyles({ variant: "outline", size: "sm" })}
              >
                View All Members
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((member) => (
            <MemberDirectoryCard
              key={member.id}
              member={member}
              basePath="/member/directory"
            />
          ))}
        </div>
      )}
    </div>
  );
}
