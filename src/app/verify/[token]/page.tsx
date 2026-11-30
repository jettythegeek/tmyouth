import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, ShieldCheck, User } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { CardTilt, Reveal } from "@/components/animate-ui";
import {
  Badge,
  Breadcrumbs,
  Card,
  CardContent,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Membership Card Verification",
  description:
    "Verify the active status of a Trademore Progressive Youth Association (TPYA) digital membership card.",
  robots: {
    index: false,
    follow: false,
  },
};

interface VerifyCardResult {
  is_valid: boolean;
  status_label: string;
  membership_number?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
  issued_at?: string | null;
}

interface VerifyPageProps {
  params: Promise<{ token: string }>;
}

export default async function VerifyMembershipCardPage({
  params,
}: VerifyPageProps) {
  const [{ token }, shellData, supabase] = await Promise.all([
    params,
    getPublicShellData(),
    createClient(),
  ]);

  const { data, error } = await supabase.rpc("verify_membership_card", {
    p_token: decodeURIComponent(token),
  });

  const parsed: VerifyCardResult =
    !error &&
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    "is_valid" in data
      ? (data as unknown as VerifyCardResult)
      : {
          is_valid: false,
          status_label: "Not Active / Invalid",
        };

  const isValid = parsed.is_valid === true;
  const fullName = parsed.full_name?.trim() || "Verified TPYA Member";
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Card Verification" },
          ]}
        />

        <div className="space-y-2">
          <Badge variant="forest">TPYA Credential Check</Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Membership Card Verification
          </h1>
          <p className="text-sm text-muted">
            Minimal public verification confirming whether a TPYA digital pass
            is currently active.
          </p>
        </div>

        {isValid ? (
          <Reveal inView={false} offset={14} zoom>
            <CardTilt maxTilt={4} shineColor="#93D35C" shineOpacity={0.18}>
              <Card className="border-[#b7dfc2] bg-[#e8f5ec]/55 shadow-sm">
            <CardContent className="space-y-6 p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#b7dfc2] pb-4">
                <div className="flex items-center gap-2.5 text-[#14532d]">
                  <ShieldCheck className="size-6 shrink-0" aria-hidden="true" />
                  <span className="font-display text-lg font-bold">
                    {parsed.status_label || "Active Verified Member"}
                  </span>
                </div>
                <StatusBadge status="verified" />
              </div>

              <div className="flex items-center gap-4">
                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#b7dfc2] bg-surface text-lg font-bold text-forest-dark">
                  {parsed.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={parsed.avatar_url}
                      alt={fullName}
                      className="size-full object-cover"
                    />
                  ) : initials ? (
                    <span aria-hidden="true">{initials}</span>
                  ) : (
                    <User className="size-6" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#14532d]/80">
                    Member Name
                  </p>
                  <p className="font-display text-xl font-bold text-ink break-words">
                    {fullName}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-[#b7dfc2] bg-surface p-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Membership Number
                  </dt>
                  <dd className="mt-1 break-all font-mono text-base font-bold text-forest-dark">
                    {parsed.membership_number || "Verified"}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Card Issued
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    {formatDate(parsed.issued_at)}
                  </dd>
                </div>
              </dl>

              <p className="text-xs leading-relaxed text-[#14532d]/85">
                To protect member privacy under the NDPA, personal contact and
                residential address details are never displayed during public
                verification.
              </p>
            </CardContent>
              </Card>
            </CardTilt>
          </Reveal>
        ) : (
          <Reveal inView={false} offset={14} zoom>
            <Card className="border-[#f5b8b8] bg-[#fef2f2]/65 shadow-sm">
            <CardContent className="space-y-4 p-5 sm:p-8">
              <div className="flex items-start gap-3 text-[#991b1b]">
                <ShieldAlert
                  className="mt-0.5 size-6 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-bold">
                    {parsed.status_label || "Not Active / Invalid"}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#991b1b]/90">
                    This membership verification token does not match an active
                    verified TPYA membership card. The card may have been
                    revoked, superseded, suspended, or the link may be
                    incomplete.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
                <Link
                  href="/contact?category=membership"
                  className={buttonStyles({
                    variant: "outline",
                    className: "w-full sm:w-auto",
                  })}
                >
                  <span>Contact Membership Committee</span>
                </Link>
                <Link
                  href="/"
                  className={buttonStyles({
                    variant: "ghost",
                    className: "w-full sm:w-auto",
                  })}
                >
                  <span>Return Home</span>
                </Link>
              </div>
            </CardContent>
            </Card>
          </Reveal>
        )}
      </div>
    </PublicShell>
  );
}
