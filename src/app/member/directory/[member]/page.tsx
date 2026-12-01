import Link from "next/link";
import { notFound } from "next/navigation";
import { Users } from "@/components/icons";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { MemberProfileView } from "@/components/directory/MemberProfileView";
import { EmptyState, FeatureGateNotice, buttonStyles } from "@/components/ui";
import { requireAuth } from "@/lib/auth";
import { loadMemberProfileDetail } from "@/lib/directory";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";

export default async function PortalMemberProfilePage({
  params,
}: {
  params: Promise<{ member: string }>;
}) {
  const [{ member }, ctx] = await Promise.all([
    params,
    requireAuth("/member/directory"),
  ]);

  if (!isFeatureEnabled(ctx.featureFlags, "committees")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Member Profile"
          description="Opt-in professional directory for verified Trademore Progressive Youth Association members."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Directory", href: "/member/directory" },
            { label: "Profile" },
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
            { label: "Directory", href: "/member/directory" },
          ]}
        />
        <EmptyState
          icon={<Users className="size-6" />}
          title="Verified Membership Required"
          description="To protect member privacy, only verified TPYA members can view profiles in the member directory."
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
  const detail = await loadMemberProfileDetail(supabase, member, {
    viewerUserId: ctx.user.id,
  });

  if (!detail) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MemberProfileView
        detail={detail}
        directoryHref="/member/directory"
        variant="portal"
      />
    </div>
  );
}
