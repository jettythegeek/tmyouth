import { BarChart3, Lock } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
import { ACADEMIC_LEVEL_LABELS, GENDER_LABELS } from "@/lib/format";
import {
  MIN_ANALYTICS_COHORT_SIZE,
  aggregateWithSmallGroupSuppression,
  type CohortBucket,
} from "@/lib/privacy";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ToastBanner,
} from "@/components/ui";
import { AccessDeniedPanel, AdminPageHeader } from "@/components/admin";
import { AnimatedNumber, RevealGroup } from "@/components/animate-ui";

function CohortCard({
  title,
  description,
  buckets,
}: {
  title: string;
  description: string;
  buckets: CohortBucket[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {buckets.length === 0 ? (
          <p className="text-sm text-muted">No records available yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {buckets.map((bucket) => (
              <li
                key={bucket.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm"
              >
                <span className="min-w-0 break-words font-medium text-ink">
                  {bucket.label.replaceAll("_", " ")}
                </span>
                {bucket.suppressed ? (
                  <Badge variant="warning" className="shrink-0">
                    <Lock className="size-3" aria-hidden="true" />
                    <span>{bucket.displayCount}</span>
                  </Badge>
                ) : (
                  <Badge variant="forest" className="shrink-0">
                    {typeof bucket.count === "number" ? (
                      <AnimatedNumber value={bucket.count} />
                    ) : (
                      bucket.displayCount
                    )}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default async function AdminAnalyticsPage() {
  const ctx = await requireAnyOfficer();

  if (!hasAnyPermission(ctx.permissions, ["members.read", "audit.view"])) {
    return (
      <AccessDeniedPanel
        requiredPermission="members.read or audit.view"
        description="Viewing aggregate privacy-preserving youth demographic analytics requires members.read or audit.view."
      />
    );
  }

  const canReadMembers = hasPermission(ctx.permissions, "members.read");
  const canViewPrivate = hasPermission(ctx.permissions, "members.view_private");
  const supabase = await createClient();

  const [
    { data: profiles },
    { data: privateDetails },
    { data: memberSkills },
    { data: skills },
    publishedAnnRes,
    publishedOppRes,
    publishedBizRes,
    eventsRes,
    rsvpsRes,
  ] = await Promise.all([
    canReadMembers
      ? supabase
          .from("member_profiles")
          .select(
            "id, membership_status, gender, academic_level, state_of_origin, employment_status, industry, owns_business",
          )
      : Promise.resolve({ data: [] }),
    canViewPrivate
      ? supabase
          .from("member_private_details")
          .select("residency_status, estate_zone")
      : Promise.resolve({ data: [] }),
    canReadMembers
      ? supabase.from("member_skills").select("skill_id")
      : Promise.resolve({ data: [] }),
    canReadMembers
      ? supabase.from("skills").select("id, name")
      : Promise.resolve({ data: [] }),
    supabase
      .from("announcements")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("businesses")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("event_registrations")
      .select("id", { count: "exact", head: true })
      .neq("status", "cancelled"),
  ]);

  const skillMap = new Map((skills ?? []).map((s) => [s.id, s.name]));

  const employmentBuckets = aggregateWithSmallGroupSuppression(
    (profiles ?? []).map((p) => p.employment_status),
  );
  const industryBuckets = aggregateWithSmallGroupSuppression(
    (profiles ?? []).map((p) => p.industry),
  );
  const genderBuckets = aggregateWithSmallGroupSuppression(
    (profiles ?? []).map((p) =>
      p.gender ? GENDER_LABELS[p.gender] ?? p.gender : null,
    ),
  );
  const academicBuckets = aggregateWithSmallGroupSuppression(
    (profiles ?? []).map((p) =>
      p.academic_level
        ? ACADEMIC_LEVEL_LABELS[p.academic_level] ?? p.academic_level
        : null,
    ),
  );
  const stateBuckets = aggregateWithSmallGroupSuppression(
    (profiles ?? []).map((p) => p.state_of_origin),
  );
  const statusBuckets = aggregateWithSmallGroupSuppression(
    (profiles ?? []).map((p) => p.membership_status),
  );
  const businessBuckets = aggregateWithSmallGroupSuppression(
    (profiles ?? []).map((p) =>
      p.owns_business ? "Owns a Business" : "No Business Listed",
    ),
  );
  const skillBuckets = aggregateWithSmallGroupSuppression(
    (memberSkills ?? []).map((ms) => skillMap.get(ms.skill_id) ?? "Other"),
  );
  const residencyBuckets = aggregateWithSmallGroupSuppression(
    (privateDetails ?? []).map((d) => d.residency_status),
  );
  const estateZoneBuckets = aggregateWithSmallGroupSuppression(
    (privateDetails ?? []).map((d) => d.estate_zone),
  );

  const platformMetrics = [
    { label: "Published Announcements", value: publishedAnnRes.count ?? 0 },
    { label: "Active Opportunities", value: publishedOppRes.count ?? 0 },
    { label: "Verified Businesses", value: publishedBizRes.count ?? 0 },
    { label: "Published Events", value: eventsRes.count ?? 0 },
    { label: "Total Event RSVPs", value: rsvpsRes.count ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Privacy-Preserving Youth Analytics"
        description="Platform engagement KPIs and aggregate membership demographics to inform empowerment programmes, skills workshops, and community planning."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Analytics" },
        ]}
        badges={
          <>
            <Badge variant="gold" className="bg-[#FEB835]/20 text-white">
              Small-Group Suppression &lt; {MIN_ANALYTICS_COHORT_SIZE}
            </Badge>
            <Badge variant="neutral" className="bg-white/10 text-white">
              <AnimatedNumber value={(profiles ?? []).length} /> total profiles
            </Badge>
          </>
        }
      />

      {/* Platform Engagement Summary */}
      <section
        aria-label="Platform engagement totals"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        {platformMetrics.map((metric) => (
          <Card key={metric.label}>
            <CardContent className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                {metric.label}
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-[#1C4425]">
                <AnimatedNumber value={metric.value} />
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <ToastBanner
        variant="info"
        title="NDPA Small-Cohort Protection Active"
        message={`To prevent re-identification of individuals in small estate segments, any non-zero cohort smaller than ${MIN_ANALYTICS_COHORT_SIZE} members is automatically suppressed from display.`}
      />

      {!canReadMembers ? (
        <EmptyState
          icon={<BarChart3 className="size-6" />}
          title="Member Demographics Require members.read"
          description="Your role grants audit access without member profile read permission."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <RevealGroup holdDelay={50}>
            <CohortCard
              title="Employment Status"
              description="Distribution across employed, self-employed, student, NYSC, and job-seeking youth."
              buckets={employmentBuckets}
            />
            <CohortCard
              title="Industry & Sector"
              description="Primary economic sectors represented among registered youth."
              buckets={industryBuckets}
            />
            <CohortCard
              title="Academic Level"
              description="Educational attainment across registered Trademore Estate youth."
              buckets={academicBuckets}
            />
            <CohortCard
              title="Gender Breakdown"
              description="Self-reported gender distribution with small-group protection."
              buckets={genderBuckets}
            />
            <CohortCard
              title="Top Reported Skills"
              description="Estate youth talent pool across technical, creative, and vocational skills."
              buckets={skillBuckets}
            />
            <CohortCard
              title="State of Origin"
              description="Regional diversity across registered members."
              buckets={stateBuckets}
            />
            <CohortCard
              title="Business Ownership"
              description="Members indicating youth-led enterprise ownership."
              buckets={businessBuckets}
            />
            <CohortCard
              title="Membership Lifecycle Status"
              description="Current verification distribution across all accounts."
              buckets={statusBuckets}
            />
            {canViewPrivate ? (
              <>
                <CohortCard
                  title="Residency Status"
                  description="Aggregate residency classification (requires members.view_private)."
                  buckets={residencyBuckets}
                />
                <CohortCard
                  title="Estate Zone / Phase"
                  description="Geographic distribution across Trademore Estate phases & zones."
                  buckets={estateZoneBuckets}
                />
              </>
            ) : (
              <Card>
                <CardHeader className="pb-4 sm:pb-6">
                  <CardTitle className="text-base">
                    Residency &amp; Estate Zone
                  </CardTitle>
                  <CardDescription>
                    Requires <code>members.view_private</code> permission to view
                    aggregate residency classifications.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}
          </RevealGroup>
        </div>
      )}
    </div>
  );
}
