import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Settings, ShieldCheck } from "@/components/icons";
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
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Privacy Policy (NDPA Notice)",
  description:
    "NDPA-aligned privacy notice for the Trademore Progressive Youth Association (TPYA) digital portal.",
};

export default async function PrivacyPage() {
  const [shellData, settings] = await Promise.all([
    getPublicShellData(),
    getSiteSettings(),
  ]);

  const contacts = settings.official_contacts;

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="space-y-4">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]}
          />
          <div className="space-y-2">
            <Badge variant="forest">NDPA-Aligned Notice</Badge>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              <AnimatedHeading text="Privacy Policy & Data Protection Notice" />
            </h1>
            <p className="text-sm text-muted">
              Nigeria Data Protection Act (NDPA) Alignment · Version 2026-v1
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="space-y-6 p-5 sm:p-8 text-sm leading-relaxed text-ink/90 sm:text-base">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">
                1. Who We Are
              </h2>
              <p>
                The Trademore Progressive Youth Association (TPYA) operates this
                digital community portal for youth residing or working in
                Trademore Estate, Ubani, Umuahia, Abia State. Secretariat contact:{" "}
                {contacts.email ? (
                  <a
                    href={`mailto:${contacts.email}`}
                    className="font-semibold text-forest underline"
                  >
                    {contacts.email}
                  </a>
                ) : (
                  <span className="text-muted">
                    available through our{" "}
                    <Link
                      href="/contact"
                      className="font-semibold text-forest underline"
                    >
                      Contact page
                    </Link>
                  </span>
                )}
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">
                2. Personal Data We Collect &amp; Separation of Private Details
              </h2>
              <ul className="list-disc space-y-1.5 pl-5 text-muted">
                <li>
                  <strong className="text-ink">Account &amp; Profile:</strong>{" "}
                  Name, email address, occupation, skills, committee interests,
                  and optional directory opt-in preferences.
                </li>
                <li>
                  <strong className="text-ink">
                    Private Residency &amp; Contact Details:
                  </strong>{" "}
                  Phone number, Trademore Estate street/phase, house/plot
                  number, residency status, and optional date of birth. These
                  are stored in a separated private record accessible only to
                  you and authorized Membership Committee officers.
                </li>
                <li>
                  <strong className="text-ink">
                    Confidential Welfare &amp; Complaint Submissions:
                  </strong>{" "}
                  Enquiries marked <em>Welfare Support</em> or{" "}
                  <em>Complaint</em>, and member welfare cases, are restricted
                  from general administrators and routed solely to designated
                  Welfare Officers.
                </li>
                <li>
                  <strong className="text-ink">
                    Anti-Abuse Rate Limiting:
                  </strong>{" "}
                  Public contact enquiries store a one-way cryptographic hash of
                  your connection IP solely to prevent automated spam.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">
                3. Lawful Basis &amp; Purpose
              </h2>
              <p className="text-muted">
                We process your personal data based on your explicit NDPA
                consent during registration, enquiry submission, or business
                listing, as well as legitimate association administration
                (verifying estate residency, issuing QR membership cards,
                coordinating events, and moderating community listings).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">
                4. Data Minimization on QR Card Verification
              </h2>
              <p className="text-muted">
                Scanning or visiting a public card verification link (
                <code className="rounded bg-soft px-1.5 py-0.5 text-xs">
                  /verify/[token]
                </code>
                ) displays only whether the membership is active, the member&apos;s
                full name, membership number, and card issuance date. Phone
                numbers, email addresses, dates of birth, and residential
                street addresses are never exposed.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">
                5. Data Retention &amp; Your NDPA Rights
              </h2>
              <p className="text-muted">
                Active member records are retained while your membership
                remains active and in accordance with TPYA&apos;s data retention
                schedule and applicable Nigerian law. Under the Nigeria Data
                Protection Act (NDPA), you have the right to access, correct,
                export, withdraw directory visibility for, or request deletion
                of your personal data.
              </p>
            </section>

            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-sm">
                <Lock
                  className="mt-0.5 size-4.5 shrink-0 text-forest"
                  aria-hidden="true"
                />
                <span>
                  Manage your directory opt-in, export, or deletion requests
                  anytime in Member Settings.
                </span>
              </div>
              <Link
                href="/member/settings"
                className={buttonStyles({
                  variant: "primary",
                  size: "sm",
                  className: "w-full shrink-0 sm:w-auto sm:whitespace-nowrap",
                })}
              >
                <Settings className="size-4 shrink-0" aria-hidden="true" />
                <span>Privacy &amp; Settings</span>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/terms"
            className={buttonStyles({
              variant: "outline",
              className: "w-full sm:w-auto",
            })}
          >
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            <span>Read Terms of Use</span>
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
