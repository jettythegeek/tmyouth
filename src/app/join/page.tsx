import type { Metadata } from "next";
import Link from "next/link";
import {
  Clock,
  CreditCard,
  ShieldAlert,
  ShieldCheck,
} from "@/components/icons";
import { JoinWizard } from "@/components/join/JoinWizard";
import { RegistrationFlow } from "@/components/join/RegistrationFlow";
import { PublicShell } from "@/components/layout/PublicShell";
import {
  Card,
  CardContent,
  SparkAccent,
  StatusBadge,
  StickerBadge,
  buttonStyles,
} from "@/components/ui";
import { getCurrentMemberContext } from "@/lib/auth";
import {
  formatDate,
  getDisplayAccountLabel,
  getRealEmail,
} from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";
import {
  activatePendingMembershipAction,
  type ApplicationPayload,
} from "./actions";

export const metadata: Metadata = {
  title: "Join TPYA",
  description:
    "Create your TPYA account and complete your Trademore Estate, Ubani, Umuahia youth membership profile.",
};

const VALID_RESIDENCY = new Set<ApplicationPayload["residency_status"]>([
  "resident_tenant",
  "resident_homeowner_family",
  "estate_worker",
  "other",
]);

const VALID_EMPLOYMENT = new Set<ApplicationPayload["employment_status"]>([
  "",
  "employed",
  "self_employed",
  "student",
  "nysc_intern",
  "seeking_opportunities",
  "other",
]);

const VALID_GENDER = new Set<ApplicationPayload["gender"]>([
  "",
  "male",
  "female",
  "prefer_not_to_say",
]);

const VALID_ACADEMIC = new Set<ApplicationPayload["academic_level"]>([
  "",
  "secondary_ssce",
  "undergraduate",
  "ond_nce",
  "hnd",
  "bachelors",
  "postgraduate",
  "vocational_trade",
  "other",
]);

export default async function JoinPage() {
  const supabase = await createClient();
  const [shellData, memberCtx, skillsRes, streetsRes] = await Promise.all([
    getPublicShellData(),
    getCurrentMemberContext(),
    supabase
      .from("skills")
      .select("id, name, category")
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("estate_streets")
      .select("id, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const activeStreets = streetsRes.data ?? [];

  if (!memberCtx) {
    return (
      <PublicShell {...shellData}>
        <section className="relative overflow-hidden bg-[#F1F8E7] py-8 sm:py-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#93D35C]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-8 h-64 w-64 rounded-full bg-[#D64215]/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-xl px-4 sm:px-6">
            <div className="mb-3 flex items-center justify-between px-1">
              <StickerBadge variant="lime" tilt="left">
                Ubani · Umuahia
              </StickerBadge>
              <SparkAccent color="orange" className="size-6" />
            </div>

            <RegistrationFlow
              skills={skillsRes.data ?? []}
              streets={activeStreets}
            />
          </div>
        </section>
      </PublicShell>
    );
  }

  const [privateRes, latestAppRes, memberSkillsRes] = await Promise.all([
    supabase
      .from("member_private_details")
      .select(
        "email, phone, whatsapp_number, date_of_birth, street_name, house_number, estate_zone, residency_status, emergency_contact_name, emergency_contact_phone",
      )
      .eq("user_id", memberCtx.user.id)
      .maybeSingle(),
    supabase
      .from("membership_applications")
      .select(
        "id, status, clarification_request_note, rejection_reason, submitted_at",
      )
      .eq("user_id", memberCtx.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("member_skills")
      .select("skill_id")
      .eq("user_id", memberCtx.user.id),
  ]);

  const profile = memberCtx.profile;
  const privateDetails = privateRes.data;
  const latestApp = latestAppRes.data;
  const status = profile?.membership_status ?? "visitor";
  const signedInLabel = getDisplayAccountLabel({
    username: profile?.username,
    email: privateDetails?.email ?? memberCtx.user.email,
    phone: privateDetails?.phone,
    fullName: profile?.full_name,
  });

  const phoneVal = privateDetails?.phone ?? "";
  const whatsappVal = privateDetails?.whatsapp_number ?? "";
  const whatsappSame = !whatsappVal || whatsappVal === phoneVal;

  return (
    <PublicShell {...shellData}>
      <div className="bg-[#F1F8E7] py-8 sm:py-12">
        <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6">
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#1C4425]/12 bg-white p-5 sm:p-6">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StickerBadge
                  variant="orange"
                  tilt="left"
                  className="bg-[#D64215] text-white"
                >
                  Membership
                </StickerBadge>
                <span className="text-xs font-medium text-[#4A6158]">
                  Trademore Estate, Ubani, Umuahia
                </span>
              </div>
              <h1 className="font-display pt-1 text-2xl font-bold tracking-tight text-[#1C4425] sm:text-3xl">
                Complete your TPYA profile
              </h1>
              <p className="truncate text-sm text-[#4A6158]">
                Signed in as{" "}
                <strong className="font-semibold text-[#1C4425]">
                  {signedInLabel}
                </strong>
              </p>
            </div>
            <StatusBadge status={status} />
          </header>

          {/* Already Verified */}
          {status === "verified" && (
            <Card className="rounded-3xl border-[#b7dfc2] bg-[#e8f5ec]/80">
              <CardContent className="space-y-5 p-6 sm:p-8">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    className="mt-0.5 size-7 shrink-0 text-[#14532d]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1.5">
                    <h2 className="font-display text-2xl font-bold tracking-tight text-[#14532d]">
                      You are already a verified TPYA member
                    </h2>
                    <p className="text-sm leading-relaxed text-[#14532d]/90 sm:text-base">
                      {profile?.membership_number
                        ? `Your active membership ID is ${profile.membership_number}. `
                        : ""}
                      Open your Member Portal to view and download your
                      QR-verifiable Digital Membership Card.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Link
                    href="/member/membership"
                    className={buttonStyles({
                      variant: "orange",
                      pill: true,
                    })}
                  >
                    <CreditCard className="size-4" aria-hidden="true" />
                    <span>Open Digital Membership Card</span>
                  </Link>
                  <Link
                    href="/member/dashboard"
                    className={buttonStyles({ variant: "outline", pill: true })}
                  >
                    <span>Go to Member Dashboard</span>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Pending Review / Legacy Submitted — One-click instant activation */}
          {(status === "pending_review" ||
            latestApp?.status === "submitted" ||
            latestApp?.status === "under_review") &&
            status !== "verified" &&
            status !== "clarification_requested" && (
              <Card className="rounded-3xl border-[#b7dfc2] bg-[#e8f5ec]/80">
                <CardContent className="space-y-5 p-6 sm:p-8">
                  <div className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 size-6 shrink-0 text-[#14532d]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-1.5">
                      <h2 className="font-display text-xl font-bold tracking-tight text-[#14532d] sm:text-2xl">
                        Your membership is ready for instant activation
                      </h2>
                      <p className="text-sm leading-relaxed text-[#14532d]/90 sm:text-base">
                        {latestApp?.submitted_at
                          ? `Registered on ${formatDate(latestApp.submitted_at)}. `
                          : ""}
                        TPYA membership is now activated automatically without manual
                        approval. Click below to issue your official TPYA membership
                        number and QR Digital ID Card immediately.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <form action={activatePendingMembershipAction}>
                      <button
                        type="submit"
                        className={buttonStyles({
                          variant: "orange",
                          pill: true,
                        })}
                      >
                        <ShieldCheck className="size-4" aria-hidden="true" />
                        <span>Activate Membership &amp; Digital Card</span>
                      </button>
                    </form>
                    <Link
                      href="/member/dashboard"
                      className={buttonStyles({
                        variant: "outline",
                        pill: true,
                      })}
                    >
                      <span>Go to Dashboard</span>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}

          {/* Rejected / Suspended / Inactive */}
          {(status === "rejected" ||
            status === "suspended" ||
            status === "inactive") && (
            <Card className="rounded-3xl border-[#f5b8b8] bg-[#fef2f2]">
              <CardContent className="space-y-4 p-6 sm:p-8">
                <div className="flex items-start gap-3">
                  <ShieldAlert
                    className="mt-0.5 size-6 shrink-0 text-[#991b1b]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1.5">
                    <h2 className="font-display text-xl font-bold tracking-tight text-[#991b1b]">
                      Membership status: {status.replaceAll("_", " ")}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#991b1b]/90">
                      {latestApp?.rejection_reason
                        ? `Review note: ${latestApp.rejection_reason}`
                        : "Please contact the Membership Committee if you believe this status needs review."}
                    </p>
                  </div>
                </div>
                <Link
                  href="/contact?category=membership"
                  className={buttonStyles({
                    variant: "outline",
                    pill: true,
                    className: "w-full sm:w-auto",
                  })}
                >
                  <span>Contact Membership Support</span>
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Editable 4-Step Wizard */}
          {(status === "visitor" ||
            status === "applicant" ||
            status === "clarification_requested") &&
            latestApp?.status !== "submitted" &&
            latestApp?.status !== "under_review" && (
              <JoinWizard
                userId={memberCtx.user.id}
                initialAvatarUrl={profile?.avatar_url}
                clarificationNote={
                  status === "clarification_requested" ||
                  latestApp?.status === "clarification_requested"
                    ? latestApp?.clarification_request_note
                    : null
                }
                skills={skillsRes.data ?? []}
                streets={activeStreets}
                initialData={{
                  full_name:
                    profile?.full_name ||
                    String(memberCtx.user.user_metadata?.full_name ?? ""),
                  username: profile?.username ?? "",
                  phone: phoneVal,
                  whatsapp_same_as_phone: whatsappSame,
                  whatsapp_number: whatsappSame ? "" : whatsappVal,
                  email:
                    privateDetails?.email ??
                    getRealEmail(memberCtx.user.email) ??
                    "",
                  date_of_birth: privateDetails?.date_of_birth ?? "",
                  gender: VALID_GENDER.has(
                    (profile?.gender ?? "") as ApplicationPayload["gender"],
                  )
                    ? ((profile?.gender ?? "") as ApplicationPayload["gender"])
                    : "",
                  state_of_origin: profile?.state_of_origin ?? "",
                  street_name: privateDetails?.street_name ?? "",
                  house_number: privateDetails?.house_number ?? "",
                  estate_zone: privateDetails?.estate_zone ?? "",
                  residency_status: VALID_RESIDENCY.has(
                    privateDetails?.residency_status as ApplicationPayload["residency_status"],
                  )
                    ? (privateDetails?.residency_status as ApplicationPayload["residency_status"])
                    : "resident_tenant",
                  emergency_contact_name:
                    privateDetails?.emergency_contact_name ?? "",
                  emergency_contact_phone:
                    privateDetails?.emergency_contact_phone ?? "",
                  academic_level: VALID_ACADEMIC.has(
                    (profile?.academic_level ??
                      "") as ApplicationPayload["academic_level"],
                  )
                    ? ((profile?.academic_level ??
                        "") as ApplicationPayload["academic_level"])
                    : "",
                  occupation: profile?.occupation ?? "",
                  employment_status: VALID_EMPLOYMENT.has(
                    (profile?.employment_status ??
                      "") as ApplicationPayload["employment_status"],
                  )
                    ? ((profile?.employment_status ??
                        "") as ApplicationPayload["employment_status"])
                    : "",
                  industry: profile?.industry ?? "",
                  education_qualification:
                    profile?.education_qualification ?? "",
                  social_link: profile?.social_link ?? "",
                  bio: profile?.bio ?? "",
                  skills: (memberSkillsRes.data ?? []).map((s) => s.skill_id),
                  interests: profile?.interests ?? [],
                  committee_interests: profile?.committee_interests ?? [],
                  owns_business: profile?.owns_business ?? false,
                  directory_opt_in: profile?.directory_opt_in ?? false,
                  ndpa_consent: false,
                }}
              />
            )}
        </div>
      </div>
    </PublicShell>
  );
}
