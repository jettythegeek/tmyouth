import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  ShieldAlert,
  Sparkles,
} from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { OpportunityActions } from "@/components/opportunities/OpportunityActions";
import {
  Badge,
  Breadcrumbs,
  buttonStyles,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatusBadge,
  ToastBanner,
} from "@/components/ui";
import {
  formatDate,
  isDeadlinePassed,
  OPPORTUNITY_CATEGORY_LABELS,
} from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";

const WORK_MODE_LABELS: Record<string, string> = {
  onsite: "On-site",
  remote: "Remote",
  hybrid: "Hybrid",
};

function toSafeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("opportunities")
    .select("title, organisation, description")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) {
    return { title: "Opportunity Not Found" };
  }

  return {
    title: `${data.title} — ${data.organisation}`,
    description: data.description.slice(0, 155),
  };
}

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [shellData, supabase] = await Promise.all([
    getPublicShellData(),
    createClient(),
  ]);

  const { data: opportunity } = await supabase
    .from("opportunities")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!opportunity) {
    notFound();
  }

  let initialSaved = false;
  if (shellData.user) {
    const { data: savedRow } = await supabase
      .from("saved_opportunities")
      .select("opportunity_id")
      .eq("user_id", shellData.user.id)
      .eq("opportunity_id", opportunity.id)
      .maybeSingle();
    initialSaved = Boolean(savedRow);
  }

  const expired = isDeadlinePassed(opportunity.deadline);
  const isClosed = opportunity.status === "closed" || expired;
  const categoryLabel =
    OPPORTUNITY_CATEGORY_LABELS[opportunity.category] ?? opportunity.category;
  const workModeLabel =
    WORK_MODE_LABELS[opportunity.work_mode] ?? opportunity.work_mode;

  const safeApplicationUrl = toSafeHttpUrl(opportunity.application_url);
  const safeSourceUrl = toSafeHttpUrl(opportunity.source_url);

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-4xl px-3 py-6 sm:px-6 sm:py-8 space-y-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Opportunities", href: "/opportunities" },
            { label: opportunity.title },
          ]}
        />

        {isClosed && (
          <ToastBanner
            variant="warning"
            title={expired && opportunity.status !== "closed" ? "Application Deadline Passed" : "Opportunity Closed"}
            message="This listing is no longer accepting active applications. Review the details below for reference only."
          />
        )}

        <Card>
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{categoryLabel}</Badge>
              <Badge variant="neutral">{workModeLabel}</Badge>
              {opportunity.is_featured && (
                <Badge variant="gold">
                  <Sparkles className="size-3" aria-hidden="true" />
                  <span>Featured</span>
                </Badge>
              )}
              {isClosed && (
                <StatusBadge
                  status="closed"
                  labelOverride={
                    expired && opportunity.status !== "closed" ? "Expired" : "Closed"
                  }
                />
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {opportunity.title}
              </h1>
              <p className="inline-flex items-center gap-2 text-base font-semibold text-forest">
                <Building2 className="size-4 shrink-0" aria-hidden="true" />
                <span>{opportunity.organisation}</span>
              </p>
            </div>

            <OpportunityActions
              opportunityId={opportunity.id}
              slug={opportunity.slug}
              title={opportunity.title}
              initialSaved={initialSaved}
              isLoggedIn={Boolean(shellData.user)}
            />
          </CardHeader>

          <CardContent className="space-y-6 pt-5">
            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas/70 p-4 sm:grid-cols-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Location
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {opportunity.location || "Not specified"}
                  </dd>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-2.5">
                <Globe className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Work Mode
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">{workModeLabel}</dd>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-2.5">
                <Clock className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Deadline
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {opportunity.deadline
                      ? formatDate(opportunity.deadline)
                      : "Rolling / No fixed deadline"}
                  </dd>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-2.5">
                <Calendar className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Published
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {formatDate(opportunity.published_at ?? opportunity.created_at)}
                  </dd>
                </div>
              </div>
            </dl>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-ink">
                Opportunity Details
              </h2>
              <p className="whitespace-pre-line text-sm sm:text-base text-ink/90 leading-relaxed">
                {opportunity.description}
              </p>
            </section>

            {opportunity.eligibility && (
              <section className="space-y-2 rounded-xl border border-border bg-soft/45 p-4">
                <h2 className="font-display text-base font-semibold text-ink">
                  Eligibility Requirements
                </h2>
                <p className="whitespace-pre-line text-sm sm:text-base text-ink/90 leading-relaxed">
                  {opportunity.eligibility}
                </p>
              </section>
            )}

            <section className="space-y-2 border-t border-border pt-4">
              <h2 className="font-display text-base font-semibold text-ink">
                Source Attribution
              </h2>
              <p className="text-sm text-muted">
                Source:{" "}
                <span className="font-medium text-ink">
                  {opportunity.source_name || "TPYA Verified Submission"}
                </span>
              </p>
              {safeSourceUrl && (
                <p>
                  <a
                    href={safeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
                  >
                    <span>View original announcement</span>
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </p>
              )}
            </section>
          </CardContent>
        </Card>

        <Card className="border-forest/25 bg-soft/40">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">How to Apply</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-3">
            {safeApplicationUrl ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted">
                  {isClosed
                    ? "The application window has closed. External link kept for reference."
                    : "Applications are handled directly on the organisation's official page."}
                </p>
                <a
                  href={safeApplicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({
                    variant: isClosed ? "outline" : "primary",
                    size: "lg",
                    className: "w-full shrink-0 sm:w-auto sm:whitespace-nowrap",
                  })}
                >
                  <span>{isClosed ? "Visit External Link" : "Apply on External Site"}</span>
                  <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <p className="text-sm text-muted leading-relaxed">
                Follow the instructions in the opportunity description or source attribution
                above to submit your application directly to {opportunity.organisation}.
              </p>
            )}

            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface p-3.5 text-xs sm:text-sm text-muted">
              <ShieldAlert
                className="mt-0.5 size-4 shrink-0 text-forest"
                aria-hidden="true"
              />
              <p>
                TPYA verifies listing sources before publishing but does not guarantee
                external selections or outcomes.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <Link
            href="/opportunities"
            className={buttonStyles({
              variant: "outline",
              className: "w-full sm:w-auto",
            })}
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>Back to All Opportunities</span>
          </Link>

          <Link
            href="/member/opportunities"
            className={buttonStyles({
              variant: "secondary",
              className: "w-full sm:w-auto",
            })}
          >
            <span>Submit an Opportunity</span>
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
