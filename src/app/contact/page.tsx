import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldAlert } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading, Reveal } from "@/components/animate-ui";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SparkAccent,
  StickerBadge,
} from "@/components/ui";
import { getCurrentMemberContext } from "@/lib/auth";
import { getPublicShellData } from "@/lib/public-shell-props";
import { getSiteSettings } from "@/lib/settings";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact the Trademore Progressive Youth Association (TPYA) in Trademore Estate, Ubani, Umuahia, Abia State for membership, partnership, welfare, or general enquiries.",
};

interface ContactPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const [{ category }, shellData, settings, memberCtx] = await Promise.all([
    searchParams,
    getPublicShellData(),
    getSiteSettings(),
    getCurrentMemberContext(),
  ]);

  const contacts = settings.official_contacts;

  return (
    <PublicShell {...shellData}>
      {/* Color-Blocked Forest Green App Header */}
      <section className="relative overflow-hidden bg-[#1C4425] py-10 text-white sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-4 h-64 w-64 rounded-full bg-[#D64215]/25 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <StickerBadge variant="lime" tilt="left">
                  Ubani · Umuahia
                </StickerBadge>
                <SparkAccent color="yellow" className="size-5" />
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                <AnimatedHeading text="Contact & Enquiries" />
              </h1>
              <p className="text-base leading-relaxed text-white/85">
                Reach out to the TPYA Secretariat in Trademore Estate, Ubani,
                Umuahia, Abia State for membership support, partnerships,
                suggestions, or confidential welfare care.
              </p>
            </div>

            <div className="relative hidden size-28 shrink-0 overflow-hidden rounded-3xl border-2 border-white/15 bg-[#F1F8E7] shadow-lg sm:block">
              <Image
                src="/illustrations/page-contact.jpg"
                alt=""
                fill
                sizes="112px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="bg-[#F1F8E7] py-10 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            {/* Official Channels Card */}
            <Reveal className="min-w-0 space-y-5">
              <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
                <CardHeader>
                  <div className="space-y-1.5">
                    <StickerBadge
                      variant="orange"
                      tilt="left"
                      className="bg-[#D64215] text-white"
                    >
                      Secretariat
                    </StickerBadge>
                    <CardTitle className="font-display pt-1 text-xl font-bold text-[#1C4425]">
                      Official Channels
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <dl className="space-y-4">
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1EB] text-[#D64215]">
                        <Mail className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-[#4A6158]">
                          Official Email
                        </dt>
                        <dd className="mt-0.5 break-all font-semibold text-[#1C4425]">
                          {contacts.email ? (
                            <a
                              href={`mailto:${contacts.email}`}
                              className="inline-flex min-h-11 sm:min-h-9 items-center text-[#1C4425] underline-offset-2 hover:underline"
                            >
                              {contacts.email}
                            </a>
                          ) : (
                            <span className="font-normal text-[#4A6158]">
                              Available via the enquiry form
                            </span>
                          )}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#E5F0D5] text-[#1C4425]">
                        <Phone className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-[#4A6158]">
                          Official Phone
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#1C4425]">
                          {contacts.phone ? (
                            <a
                              href={`tel:${contacts.phone}`}
                              className="inline-flex min-h-11 sm:min-h-9 items-center text-[#1C4425] underline-offset-2 hover:underline"
                            >
                              {contacts.phone}
                            </a>
                          ) : (
                            <span className="font-normal text-[#4A6158]">
                              Available via the enquiry form
                            </span>
                          )}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#FEF6E0] text-[#1C4425]">
                        <MapPin className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-[#4A6158]">
                          Secretariat Location
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#1C4425]">
                          {contacts.office_address ||
                            "Trademore Estate, Ubani, Umuahia, Abia State"}
                        </dd>
                      </div>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              <Card className="rounded-3xl border-[#1C4425]/12 bg-[#E5F0D5]">
                <CardContent className="flex items-start gap-3 p-5 text-sm text-[#1C4425]">
                  <ShieldAlert
                    className="mt-0.5 size-5 shrink-0 text-[#D64215]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1.5">
                    <p className="font-semibold text-[#1C4425]">
                      Track enquiries in your Member Portal
                    </p>
                    <p className="leading-relaxed text-[#385147]">
                      Signed-in members can submit and follow up directly under{" "}
                      <Link
                        href="/member/feedback"
                        className="font-semibold text-[#D64215] underline underline-offset-4"
                      >
                        Feedback &amp; Support
                      </Link>
                      .
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Reveal>

            {/* Enquiry Form */}
            <Reveal delay={90} className="min-w-0">
              <ContactForm
                defaultCategory={category}
                defaultName={memberCtx?.profile?.full_name || ""}
                defaultContact={
                  memberCtx?.user.email &&
                  !memberCtx.user.email.endsWith("@users.tpya.internal")
                    ? memberCtx.user.email
                    : ""
                }
              />
            </Reveal>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
