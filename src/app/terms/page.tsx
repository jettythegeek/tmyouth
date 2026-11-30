import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, FileText, ShieldCheck } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading } from "@/components/animate-ui";
import {
  Badge,
  Breadcrumbs,
  Card,
  CardContent,
  buttonStyles,
} from "@/components/ui";
import { getPublicShellData } from "@/lib/public-shell-props";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Terms of Use, marketplace disclaimer, and opportunity external-link disclaimer for the TPYA digital portal.",
};

export default async function TermsPage() {
  const shellData = await getPublicShellData();

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="space-y-4">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Terms of Use" }]}
          />
          <div className="space-y-2">
            <Badge variant="forest">Platform Terms</Badge>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              <AnimatedHeading text="Terms of Use" />
            </h1>
            <p className="text-sm text-muted">
              Trademore Progressive Youth Association (TPYA) Digital Portal
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="space-y-6 p-5 sm:p-8 text-sm leading-relaxed text-ink/90 sm:text-base">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">
                1. Acceptance &amp; Community Conduct
              </h2>
              <p className="text-muted">
                By accessing the TPYA portal, submitting a membership
                application, or posting approved content, you agree to provide
                truthful information, respect fellow Trademore Estate residents,
                and refrain from harassment, fraud, impersonation, or spam.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">
                2. Membership Verification &amp; Digital ID Cards
              </h2>
              <p className="text-muted">
                Membership approval is subject to review by the TPYA Membership
                Committee. Digital membership cards remain the administrative
                credential of TPYA and may be suspended or revoked if
                membership lapses, eligibility changes, or association rules
                are breached.
              </p>
            </section>

            <section className="space-y-2 rounded-2xl border border-[#f2d08a] bg-[#fef6e7]/70 p-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#6d4e0e]">
                <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
                <span>3. Youth Marketplace Disclaimer</span>
              </h2>
              <p className="text-[#6d4e0e]/95">
                TPYA provides the Youth Marketplace strictly as a community
                directory to showcase businesses operated by verified TPYA
                members.{" "}
                <strong>
                  TPYA is not a party to, broker for, escrow agent, or
                  guarantor of any transaction
                </strong>{" "}
                between buyers and business owners. Users are responsible for
                exercising independent due diligence on pricing, quality,
                delivery, and payments. Suspected misleading listings may be
                reported for moderation review.
              </p>
            </section>

            <section className="space-y-2 rounded-2xl border border-border bg-soft/60 p-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <FileText className="size-5 shrink-0 text-forest" aria-hidden="true" />
                <span>4. Opportunities External-Link Disclaimer</span>
              </h2>
              <p className="text-muted">
                The Opportunities Hub lists jobs, internships, scholarships,
                grants, and training programmes submitted by members or officers
                for community awareness. Many listings link to external
                third-party websites operated by independent employers or
                foundations. TPYA does not control external websites, cannot
                guarantee selection outcomes, and advises users never to pay
                unverified recruitment fees.
              </p>
            </section>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/privacy"
            className={buttonStyles({
              variant: "outline",
              className: "w-full sm:w-auto",
            })}
          >
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            <span>Read Privacy Policy</span>
          </Link>
          <Link
            href="/contact"
            className={buttonStyles({
              variant: "ghost",
              className: "w-full sm:w-auto",
            })}
          >
            <span>Contact TPYA</span>
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
