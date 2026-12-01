import Link from "next/link";
import { Building2 } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { RevealGroup } from "@/components/animate-ui";
import { CommitteeMembershipControls } from "@/components/member/CommitteeMembershipControls";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";

export default async function MemberCommitteesPage() {
  const ctx = await requireAuth("/member/committees");

  if (!isFeatureEnabled(ctx.featureFlags, "committees")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Committees"
          description="Join TPYA working committees to serve Trademore Estate youth initiatives."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Committees" },
          ]}
        />
        <FeatureGateNotice
          title="Committees Module Is Currently Paused"
          description="TPYA leadership has temporarily paused the Committees module in Settings."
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

  if (!ctx.isVerifiedMember && !ctx.permissions.includes("committees.manage")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Committees"
          description="Discover TPYA working committees and submit membership requests."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Committees" },
          ]}
        />
        <EmptyState
          icon={<Building2 className="size-6" />}
          title="Verified Membership Required"
          description="Committees are open to verified TPYA members. Complete verification to request membership."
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
  const [{ data: committees }, { data: myMemberships }] = await Promise.all([
    supabase
      .from("committees")
      .select("*")
      .eq("status", "active")
      .order("name", { ascending: true }),
    supabase
      .from("committee_members")
      .select("*")
      .eq("user_id", ctx.user.id),
  ]);

  const membershipMap = new Map(
    (myMemberships ?? []).map((m) => [m.committee_id, m]),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="Committees"
        description="Discover active TPYA working committees and submit or manage your committee requests."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Committees" },
        ]}
      />

      {!committees || committees.length === 0 ? (
        <EmptyState
          icon={<Building2 className="size-6" />}
          title="No active committees configured"
          description="Active working committees established by TPYA leadership will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <RevealGroup holdDelay={55}>
            {committees.map((committee) => {
              const membership = membershipMap.get(committee.id) ?? null;
              return (
                <Card key={committee.id} interactive className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={committee.status} />
                    {membership && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="neutral">
                          {membership.role_in_committee}
                        </Badge>
                        <StatusBadge status={membership.status} />
                      </div>
                    )}
                  </div>
                  <CardTitle className="pt-1">{committee.name}</CardTitle>
                  {membership && (
                    <CardDescription>
                      Requested {formatDate(membership.requested_at)}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-ink/90 leading-relaxed">
                    {committee.mandate || "Working committee supporting TPYA programmes."}
                  </p>
                  <CommitteeMembershipControls
                    committeeId={committee.id}
                    membership={membership}
                  />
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
