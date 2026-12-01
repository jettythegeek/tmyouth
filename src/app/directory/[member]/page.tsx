import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/layout/PublicShell";
import { MemberProfileView } from "@/components/directory/MemberProfileView";
import { FeatureGateNotice, buttonStyles } from "@/components/ui";
import { loadMemberProfileDetail } from "@/lib/directory";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getPublicShellData } from "@/lib/public-shell-props";
import { getSiteSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

interface PublicMemberProfilePageProps {
  params: Promise<{ member: string }>;
}

export async function generateMetadata({
  params,
}: PublicMemberProfilePageProps): Promise<Metadata> {
  const [{ member }, supabase] = await Promise.all([params, createClient()]);
  const detail = await loadMemberProfileDetail(supabase, member, {});

  if (!detail) {
    return {
      title: "Member Profile Not Found",
    };
  }

  const fullName = detail.profile.full_name?.trim() || "TPYA Member";
  const headline = [detail.profile.occupation, detail.profile.industry]
    .filter(Boolean)
    .join(" · ");

  return {
    title: `${fullName} — TPYA Member Profile`,
    description:
      detail.profile.bio?.slice(0, 155) ||
      (headline
        ? `${fullName} (${headline}) — Verified Trademore Progressive Youth Association member.`
        : `View ${fullName}'s verified Trademore Progressive Youth Association member profile, skills, and businesses.`),
  };
}

export default async function PublicMemberProfilePage({
  params,
}: PublicMemberProfilePageProps) {
  const [{ member }, shellData, settings, supabase] = await Promise.all([
    params,
    getPublicShellData(),
    getSiteSettings(),
    createClient(),
  ]);

  if (!isFeatureEnabled(settings.feature_flags, "committees")) {
    return (
      <PublicShell {...shellData}>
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

  const detail = await loadMemberProfileDetail(supabase, member, {
    viewerUserId: shellData.user?.id ?? null,
  });

  if (!detail) {
    notFound();
  }

  return (
    <PublicShell {...shellData}>
      <div className="bg-[#F1F8E7] py-6 sm:py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <MemberProfileView
            detail={detail}
            directoryHref="/directory"
            variant="public"
          />
        </div>
      </div>
    </PublicShell>
  );
}
