import Link from "next/link";
import { Briefcase, ExternalLink, Mail, Phone, Users } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { ACADEMIC_LEVEL_LABELS } from "@/lib/format";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { stripPrivateProfileFields } from "@/lib/privacy";
import { createClient } from "@/lib/supabase/server";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { RevealGroup } from "@/components/animate-ui";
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

  // NEVER query member_private_details; select only directory-safe columns
  const [
    { data: rawProfiles },
    { data: memberSkills },
    { data: allSkills },
    { data: superAdminAssignments },
  ] = await Promise.all([
    supabase
      .from("member_profiles")
      .select(
        "id, full_name, username, academic_level, social_link, avatar_url, occupation, employment_status, industry, education_qualification, bio, interests, committee_interests, owns_business, directory_opt_in, show_email_in_directory, show_phone_in_directory, membership_status",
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
    supabase
      .from("role_assignments")
      .select("user_id, roles!inner(slug)")
      .eq("roles.slug", "super_admin")
      .is("revoked_at", null),
  ]);

  const superAdminIds = new Set(
    (superAdminAssignments ?? []).map((row) => row.user_id),
  );

  const safeProfiles = (rawProfiles ?? [])
    .filter((row) => !superAdminIds.has(row.id))
    .map((row) => stripPrivateProfileFields(row));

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
  ).sort();

  const filtered = safeProfiles.filter((member) => {
    const userSkills = skillsByUser.get(member.id) ?? [];
    if (industryFilter && member.industry !== industryFilter) return false;
    if (skillFilter && !userSkills.some((s) => s.id === skillFilter)) return false;
    if (q) {
      const haystack = [
        member.full_name,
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Member Directory"
        description="Searchable opt-in professional directory of verified Trademore youth."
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
      <form
        method="get"
        className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-4"
      >
        <Input
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Search name, skill, role..."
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
            ...(allSkills ?? []).map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
        <div className="flex flex-col gap-2.5 sm:col-span-4 sm:flex-row sm:flex-wrap sm:items-center">
          <Button type="submit" size="sm" className="w-full sm:w-auto">
            Search Directory
          </Button>
          {(q || industryFilter || skillFilter) && (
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
      </form>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title="No matching directory members"
          description="Try broadening your search query, or opt in via Privacy & Settings to appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <RevealGroup holdDelay={45}>
            {filtered.map((member) => {
              const userSkills = skillsByUser.get(member.id) ?? [];
              return (
                <Card key={member.id} interactive>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-soft text-sm font-bold text-forest-dark">
                        {member.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={member.avatar_url}
                            alt={member.full_name}
                            className="size-full object-cover"
                          />
                        ) : (
                          member.full_name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="break-words">
                          {member.full_name || "TPYA Member"}
                        </CardTitle>
                        {member.username ? (
                          <p className="text-xs font-medium text-muted break-all">
                            @{member.username}
                          </p>
                        ) : null}
                        <CardDescription className="line-clamp-2">
                          {member.occupation || "Verified Member"}
                          {member.academic_level
                            ? ` · ${ACADEMIC_LEVEL_LABELS[member.academic_level] ?? member.academic_level}`
                            : ""}
                          {member.industry ? ` · ${member.industry}` : ""}
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {member.bio && (
                    <p className="text-sm text-ink/90 line-clamp-3 leading-relaxed">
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

                  <div className="flex flex-wrap gap-2 pt-1 text-xs text-muted">
                    {member.owns_business && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-canvas px-2 py-1 font-medium text-ink">
                        <Briefcase className="size-3.5 text-forest" aria-hidden="true" />
                        <span>Business Owner</span>
                      </span>
                    )}
                    {member.show_email_in_directory && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-canvas px-2 py-1 font-medium text-ink">
                        <Mail className="size-3.5 text-forest" aria-hidden="true" />
                        <span>Email Contact Enabled</span>
                      </span>
                    )}
                    {member.show_phone_in_directory && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-canvas px-2 py-1 font-medium text-ink">
                        <Phone className="size-3.5 text-forest" aria-hidden="true" />
                        <span>Phone Contact Enabled</span>
                      </span>
                    )}
                    {member.social_link && /^https?:\/\//i.test(member.social_link) && (
                      <a
                        href={member.social_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-forest/25 bg-surface px-3 py-1.5 font-semibold text-forest hover:bg-soft hover:underline"
                      >
                        <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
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
    </div>
  );
}
