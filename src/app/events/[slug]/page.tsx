import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Lock,
  MapPin,
  Users,
} from "@/components/icons";
import { EventRsvpPanel } from "@/components/events/EventRsvpPanel";
import { PublicShell } from "@/components/layout/PublicShell";
import {
  Badge,
  Breadcrumbs,
  buttonStyles,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ToastBanner,
} from "@/components/ui";
import { getCurrentMemberContext } from "@/lib/auth";
import {
  EVENT_CATEGORY_LABELS,
  formatDateTime,
  isDeadlinePassed,
} from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

interface ScheduleEntry {
  time?: string;
  title: string;
  speaker?: string;
  description?: string;
}

function parseSchedule(raw: Json): ScheduleEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: ScheduleEntry[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      entries.push({ title: item.trim() });
    } else if (item && typeof item === "object" && !Array.isArray(item)) {
      const obj = item as Record<string, unknown>;
      const title =
        typeof obj.title === "string" && obj.title.trim()
          ? obj.title.trim()
          : typeof obj.activity === "string" && obj.activity.trim()
            ? obj.activity.trim()
            : "";
      if (!title) continue;
      entries.push({
        time: typeof obj.time === "string" ? obj.time.trim() : undefined,
        title,
        speaker: typeof obj.speaker === "string" ? obj.speaker.trim() : undefined,
        description:
          typeof obj.description === "string" ? obj.description.trim() : undefined,
      });
    }
  }
  return entries;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("title, description")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) {
    return { title: "Event Not Found" };
  }

  return {
    title: data.title,
    description: data.description.slice(0, 155),
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [shellData, memberCtx, supabase] = await Promise.all([
    getPublicShellData(),
    getCurrentMemberContext(),
    createClient(),
  ]);

  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!event) {
    notFound();
  }

  const userRegPromise = memberCtx
    ? supabase
        .from("event_registrations")
        .select("id")
        .eq("event_id", event.id)
        .eq("user_id", memberCtx.user.id)
        .eq("status", "registered")
        .maybeSingle()
    : Promise.resolve({ data: null });

  const regCountPromise = supabase
    .from("event_registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", event.id)
    .eq("status", "registered");

  const [{ data: userReg }, { count: activeRegistrationsCount }] = await Promise.all([
    userRegPromise,
    regCountPromise,
  ]);

  const activeCount = activeRegistrationsCount ?? 0;
  const remainingCapacity =
    event.capacity !== null ? Math.max(0, event.capacity - activeCount) : null;
  const isFull = remainingCapacity !== null && remainingCapacity <= 0;
  const rsvpDeadlinePassed = isDeadlinePassed(event.rsvp_deadline);
  const categoryLabel = EVENT_CATEGORY_LABELS[event.category] ?? event.category;
  const scheduleEntries = parseSchedule(event.schedule);
  const unconfirmedLabel =
    event.venue_tbd && event.time_tbd
      ? "Venue & time unconfirmed"
      : event.venue_tbd
        ? "Venue unconfirmed"
        : event.time_tbd
          ? "Time unconfirmed"
          : null;

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-4xl px-3 py-6 sm:px-6 sm:py-8 space-y-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Events", href: "/events" },
            { label: event.title },
          ]}
        />

        {unconfirmedLabel && (
          <ToastBanner
            variant="warning"
            title={unconfirmedLabel}
            message="Final venue or start time is awaiting confirmation from the TPYA executive committee. RSVP to stay updated."
          />
        )}

        <Card className="overflow-hidden">
          {event.cover_image_url && (
            <div className="h-48 w-full border-b border-border bg-soft sm:h-64">
              <img
                src={event.cover_image_url}
                alt={event.title}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{categoryLabel}</Badge>
              <Badge variant={event.visibility === "members_only" ? "gold" : "neutral"}>
                {event.visibility === "members_only" && (
                  <Lock className="size-3" aria-hidden="true" />
                )}
                <span>
                  {event.visibility === "members_only"
                    ? "Verified Members Only"
                    : "Public Event"}
                </span>
              </Badge>
              {unconfirmedLabel && (
                <Badge variant="warning">{unconfirmedLabel}</Badge>
              )}
              {event.status === "completed" && (
                <Badge variant="neutral">Completed</Badge>
              )}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {event.title}
            </h1>
          </CardHeader>

          <CardContent className="space-y-6 pt-4">
            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas/70 p-4 sm:grid-cols-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <Clock className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Date &amp; Time
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {formatDateTime(event.start_at, { timeTbd: event.time_tbd })}
                    {event.end_at && !event.time_tbd && (
                      <span className="block text-xs text-muted">
                        Ends: {formatDateTime(event.end_at)}
                      </span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Venue
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {event.venue_tbd
                      ? event.venue || "Venue & time unconfirmed"
                      : event.venue || "Trademore Estate"}
                  </dd>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-2.5">
                <Users className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Organiser
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {event.organiser_name || "TPYA Secretariat"}
                  </dd>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-2.5">
                <Calendar
                  className="mt-0.5 size-4 shrink-0 text-forest"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Capacity
                  </dt>
                  <dd className="break-words text-sm font-medium text-ink">
                    {remainingCapacity !== null && event.capacity !== null
                      ? `${remainingCapacity} of ${event.capacity} spots remaining`
                      : "Open capacity"}
                    {event.rsvp_deadline && (
                      <span className="block text-xs text-muted">
                        RSVP closes: {formatDateTime(event.rsvp_deadline)}
                      </span>
                    )}
                  </dd>
                </div>
              </div>
            </dl>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-ink">
                About This Event
              </h2>
              <p className="whitespace-pre-line text-sm sm:text-base text-ink/90 leading-relaxed">
                {event.description}
              </p>
            </section>

            {scheduleEntries.length > 0 && (
              <section aria-labelledby="schedule-heading" className="space-y-3">
                <h2
                  id="schedule-heading"
                  className="font-display text-lg font-semibold text-ink"
                >
                  Schedule Timeline
                </h2>
                <ol className="space-y-3 border-l-2 border-forest/30 pl-4">
                  {scheduleEntries.map((item, idx) => (
                    <li key={`${item.title}-${idx}`} className="relative space-y-0.5">
                      <span
                        className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-forest"
                        aria-hidden="true"
                      />
                      {item.time && (
                        <p className="text-xs font-semibold uppercase tracking-wide text-forest">
                          {item.time}
                        </p>
                      )}
                      <p className="text-sm sm:text-base font-semibold text-ink">
                        {item.title}
                      </p>
                      {item.speaker && (
                        <p className="text-xs text-muted">Lead: {item.speaker}</p>
                      )}
                      {item.description && (
                        <p className="text-sm text-muted leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {event.gallery_urls.length > 0 && (
              <section aria-labelledby="gallery-heading" className="space-y-3">
                <h2
                  id="gallery-heading"
                  className="font-display text-lg font-semibold text-ink"
                >
                  Photo Gallery
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {event.gallery_urls.map((url, idx) => (
                    <figure
                      key={`${url}-${idx}`}
                      className="overflow-hidden rounded-xl border border-border bg-soft"
                    >
                      <img
                        src={url}
                        alt={`${event.title} photo ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        className="h-44 w-full object-cover"
                      />
                    </figure>
                  ))}
                </div>
              </section>
            )}
          </CardContent>
        </Card>

        <Card className="border-forest/25">
          <CardHeader>
            <CardTitle className="text-lg">Event Registration (RSVP)</CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <EventRsvpPanel
              eventId={event.id}
              slug={event.slug}
              visibility={event.visibility}
              status={event.status}
              rsvpDeadlinePassed={rsvpDeadlinePassed}
              isFull={isFull}
              isLoggedIn={Boolean(memberCtx)}
              isVerifiedMember={Boolean(memberCtx?.isVerifiedMember)}
              initialRegistered={Boolean(userReg)}
            />
          </CardContent>
        </Card>

        <div>
          <Link
            href="/events"
            className={buttonStyles({ variant: "outline" })}
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>Back to Events &amp; Activities</span>
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
