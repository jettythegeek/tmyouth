import Link from "next/link";
import { Users } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { loadMemberDirectoryData } from "@/lib/directory";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { MemberDirectoryCard } from "@/components/directory/MemberDirectoryCard";
import { RevealGroup } from "@/components/animate-ui";
import {
  Button,
  EmptyState,
  FeatureGateNotice,
  Input,
  Select,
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Member Directory"
        description="Searchable opt-in professional directory of verified Trademore youth. Click any member to view their full profile and businesses."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Directory" },
        ]}
        actions={
          <Link
            href="/member/settings"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Directory Privacy
          </Link>
        }
      />

      {/* Search & Filters */}
      <search>
        <form
          method="get"
          aria-label="Filter member directory"
          className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-4"
        >
          <Input
            name="q"
            type="search"
            defaultValue={params.q ?? ""}
            placeholder="Search name, skill, role, interest..."
            aria-label="Search member directory"
            className="sm:col-span-2"
          />
          <Select
            name="industry"
            defaultValue={industryFilter}
            aria-label="Filter by industry"
            options={[
              { value: "", label: "All Industries" },
              ...industries.map((ind) => ({ value: ind, label: ind })),
            ]}
          />
          <Select
            name="skill"
            defaultValue={skillFilter}
            aria-label="Filter by skill"
            options={[
              { value: "", label: "All Skills" },
              ...allSkills.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
          <div className="flex flex-col gap-2.5 sm:col-span-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button type="submit" size="sm" className="w-full sm:w-auto">
                Search Directory
              </Button>
              {hasFilters && (
                <Link
                  href="/member/directory"
                  className={buttonStyles({
                    variant: "ghost",
                    size: "sm",
                    className: "w-full sm:w-auto",
                  })}
                >
                  Reset
                </Link>
              )}
            </div>
            <p className="text-xs text-muted">
              Showing{" "}
              <strong className="font-semibold text-ink">
                {filtered.length}
              </strong>{" "}
              of {members.length} verified{" "}
              {members.length === 1 ? "member" : "members"}
            </p>
          </div>
        </form>
      </search>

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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <RevealGroup holdDelay={45}>
            {filtered.map((member) => (
              <MemberDirectoryCard
                key={member.id}
                member={member}
                basePath="/member/directory"
              />
            ))}
          </RevealGroup>
        </div>
      )}
    </div>
  );
}
