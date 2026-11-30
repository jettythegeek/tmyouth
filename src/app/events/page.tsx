import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  CalendarDays,
  Clock,
  List,
  MapPin,
  Users,
} from "@/components/icons";
import { EventsCalendarView } from "@/components/events/EventsCalendarView";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading, RevealGroup } from "@/components/animate-ui";
import {
  Badge,
  buttonStyles,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  SparkAccent,
  StickerBadge,
} from "@/components/ui";
import { EVENT_CATEGORY_LABELS, formatDateTime } from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export const metadata: Metadata = {
  title: "Events & Activities",
  description:
    "View upcoming Trademore Progressive Youth Association (TPYA) meetings, sports tournaments, sanitation days, workshops, and outreach in Trademore Estate, Ubani, Umuahia.",
};

type EventRow = Database["public"]["Tables"]["events"]["Row"];

interface EventsSearchParams {
  view?: string;
  category?: string;
}

const ORANGE_CTA_CLASSES =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#D64215] px-5 py-2.5 text-sm sm:text-base font-semibold text-white shadow-xs transition-[background-color,transform] duration-150 ease-out hover:bg-[#B8350E] active:bg-[#9E2E0C] motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FEB835] select-none cursor-pointer";

function getUnconfirmedLabel(event: Pick<EventRow, "venue_tbd" | "time_tbd">): string | null {
  if (event.venue_tbd && event.time_tbd) return "Venue & time unconfirmed";
  if (event.venue_tbd) return "Venue unconfirmed";
  if (event.time_tbd) return "Time unconfirmed";
  return null;
}

async function fetchEventsData(category: string) {
  const [shellData, supabase] = await Promise.all([
    getPublicShellData(),
    createClient(),
  ]);

  let query = supabase
    .from("events")
    .select("*")
    .in("status", ["published", "completed"])
    .order("start_at", { ascending: true });

  if (category) {
    query = query.eq("category", category);
  }

  const { data: events, error } = await query;
  return {
    shellData,
    allEvents: events ?? [],
    error,
    nowMs: Date.now(),
  };
}

function EventCard({ event }: { event: EventRow }) {
  const categoryLabel = EVENT_CATEGORY_LABELS[event.category] ?? event.category;
  const unconfirmedLabel = getUnconfirmedLabel(event);
  const isCompleted = event.status === "completed";

  return (
    <Card
      interactive
      className="flex flex-col justify-between overflow-hidden rounded-2xl border-[#DCE7D8] bg-white"
    >
      <div className="min-w-0">
        {event.cover_image_url && (
          <div className="h-44 w-full border-b border-[#DCE7D8] bg-[#F1F8E7]">
            <img
              src={event.cover_image_url}
              alt={event.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <CardHeader className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="forest"
              className="border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
            >
              {categoryLabel}
            </Badge>
            <Badge variant={event.visibility === "members_only" ? "gold" : "neutral"}>
              {event.visibility === "members_only" ? "Members Only" : "Public Event"}
            </Badge>
            {isCompleted && <Badge variant="neutral">Completed</Badge>}
            {unconfirmedLabel && (
              <Badge variant="warning">{unconfirmedLabel}</Badge>
            )}
            {event.is_demo && <Badge variant="warning">Sample</Badge>}
          </div>
          <CardTitle className="break-words text-[#1C4425]">
            {event.title}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3.5 pt-3">
          <p className="line-clamp-3 text-sm leading-relaxed text-muted">
            {event.description}
          </p>

          <dl className="space-y-2 rounded-xl bg-[#F1F8E7]/70 p-3 text-xs sm:text-sm text-muted">
            <div className="flex items-start gap-2">
              <dt className="sr-only">Date and time</dt>
              <Clock
                className="mt-0.5 size-4 shrink-0 text-[#B8350E]"
                aria-hidden="true"
              />
              <dd className="min-w-0 break-words font-medium text-[#1C4425]">
                {formatDateTime(event.start_at, { timeTbd: event.time_tbd })}
              </dd>
            </div>
            <div className="flex items-start gap-2">
              <dt className="sr-only">Venue</dt>
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-[#1C4425]"
                aria-hidden="true"
              />
              <dd className="min-w-0 break-words">
                {event.venue_tbd
                  ? event.venue || "Venue & time unconfirmed"
                  : event.venue || "Trademore Estate, Ubani, Umuahia"}
              </dd>
            </div>
            {event.organiser_name && (
              <div className="flex items-start gap-2">
                <dt className="sr-only">Organiser</dt>
                <Users
                  className="mt-0.5 size-4 shrink-0 text-[#1C4425]"
                  aria-hidden="true"
                />
                <dd className="min-w-0 break-words">{event.organiser_name}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </div>

      <CardFooter className="pt-1">
        {isCompleted ? (
          <Link
            href={`/events/${event.slug}`}
            className={buttonStyles({
              variant: "outline",
              fullWidth: true,
              pill: true,
            })}
          >
            View Event Recap
          </Link>
        ) : (
          <Link
            href={`/events/${event.slug}`}
            className={`${ORANGE_CTA_CLASSES} w-full`}
          >
            Event Details &amp; RSVP
          </Link>
        )}
      </CardFooter>
    </Card>
  );
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<EventsSearchParams>;
}) {
  const params = await searchParams;
  const viewMode = params.view === "calendar" ? "calendar" : "list";
  const category =
    params.category && params.category in EVENT_CATEGORY_LABELS
      ? params.category
      : "";

  const { shellData, allEvents, error, nowMs } = await fetchEventsData(category);

  const upcomingEvents = allEvents.filter(
    (ev) => ev.status === "published" && new Date(ev.end_at ?? ev.start_at).getTime() >= nowMs,
  );
  const pastEvents = allEvents.filter(
    (ev) => ev.status === "completed" || new Date(ev.end_at ?? ev.start_at).getTime() < nowMs,
  );

  const initialAnchorDate = upcomingEvents[0]
    ? new Date(upcomingEvents[0].start_at)
    : allEvents[0]
      ? new Date(allEvents[0].start_at)
      : new Date();
  const initialYear = Number.isNaN(initialAnchorDate.getTime())
    ? new Date().getFullYear()
    : initialAnchorDate.getFullYear();
  const initialMonthIndex = Number.isNaN(initialAnchorDate.getTime())
    ? new Date().getMonth()
    : initialAnchorDate.getMonth();

  const buildEventsHref = (nextView: "list" | "calendar", nextCategory: string) => {
    const sp = new URLSearchParams();
    if (nextView === "calendar") sp.set("view", "calendar");
    if (nextCategory) sp.set("category", nextCategory);
    const qs = sp.toString();
    return qs ? `/events?${qs}` : "/events";
  };

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6 sm:py-8">
        {/* Vibrant Color-Blocked Hero Header */}
        <header className="relative overflow-hidden rounded-3xl bg-[#1C4425] p-5 text-white shadow-sm sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 size-56 rounded-full bg-[#FEB835]/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/3 size-48 rounded-full bg-[#93D35C]/15 blur-2xl"
          />

          <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <StickerBadge variant="lime" tilt="left">
                  Community Calendar
                </StickerBadge>
              </div>

              <div className="flex items-start gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  <AnimatedHeading text="Events & Activities" />
                </h1>
                <SparkAccent color="yellow" className="-mt-1 size-6 sm:size-7" />
              </div>

              <p className="max-w-2xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
                Assemblies, sanitation days, sports tournaments, empowerment workshops,
                and community outreach across Abia State.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div
                  role="group"
                  aria-label="Event view mode"
                  className="grid w-full grid-cols-2 gap-1 rounded-full border border-white/20 bg-white/10 p-1 sm:inline-flex sm:w-auto sm:shrink-0"
                >
                  <Link
                    href={buildEventsHref("list", category)}
                    aria-current={viewMode === "list" ? "page" : undefined}
                    className={[
                      "inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:gap-2 sm:px-4 sm:text-sm",
                      viewMode === "list"
                        ? "bg-[#D64215] text-white shadow-xs"
                        : "text-white hover:bg-white/15",
                    ].join(" ")}
                  >
                    <List className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">List</span>
                    <span className="hidden sm:inline">View</span>
                  </Link>
                  <Link
                    href={buildEventsHref("calendar", category)}
                    aria-current={viewMode === "calendar" ? "page" : undefined}
                    className={[
                      "inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:gap-2 sm:px-4 sm:text-sm",
                      viewMode === "calendar"
                        ? "bg-[#D64215] text-white shadow-xs"
                        : "text-white hover:bg-white/15",
                    ].join(" ")}
                  >
                    <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">Calendar</span>
                    <span className="hidden sm:inline">View</span>
                  </Link>
                </div>

                <Link
                  href="/member/events"
                  className={buttonStyles({
                    variant: "white",
                    pill: true,
                    className: "w-full sm:w-auto",
                  })}
                >
                  <Calendar className="size-4 shrink-0" aria-hidden="true" />
                  <span>My RSVPs &amp; Passes</span>
                </Link>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="w-52 overflow-hidden rounded-2xl border border-white/15 bg-[#F1F8E7] p-2 shadow-sm">
                <Image
                  src="/illustrations/hub-events.jpg"
                  alt=""
                  width={360}
                  height={270}
                  className="h-auto w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* Category Filter Pills */}
        <nav aria-label="Event categories" className="min-w-0">
          <div
            data-nowrap="true"
            className="-mx-3 flex flex-nowrap items-center gap-2 overflow-x-auto snap-x snap-mandatory px-3 pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
          >
            <Link
              href={buildEventsHref(viewMode, "")}
              aria-current={!category ? "page" : undefined}
              className={[
                "snap-start shrink-0 inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                !category
                  ? "border-[#D64215] bg-[#D64215] text-white shadow-xs"
                  : "border-[#DCE7D8] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
              ].join(" ")}
            >
              All Events
            </Link>
            {Object.entries(EVENT_CATEGORY_LABELS).map(([key, label]) => {
              const active = category === key;
              return (
                <Link
                  key={key}
                  href={buildEventsHref(viewMode, key)}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "snap-start shrink-0 inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                    active
                      ? "border-[#D64215] bg-[#D64215] text-white shadow-xs"
                      : "border-[#DCE7D8] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
                  ].join(" ")}
                >
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>

        {error ? (
          <EmptyState
            icon={<Calendar className="size-6" />}
            title="Unable to load events right now"
            description="Please refresh the page or try again shortly."
          />
        ) : allEvents.length === 0 ? (
          !category ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#DCE7D8] bg-[#F1F8E7]/60 px-5 py-10 text-center sm:px-8 sm:py-12">
              <Image
                src="/illustrations/hub-events.jpg"
                alt=""
                width={480}
                height={360}
                className="mb-5 h-auto w-full max-w-[210px] rounded-2xl object-contain shadow-xs"
              />
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No upcoming events published yet
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Check back soon for new assemblies, workshops, and community outreach
                dates in Trademore Estate, Ubani, Umuahia.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#F2C7B8] bg-[#FFF4EE]/70 px-5 py-10 text-center sm:px-8 sm:py-12">
              <Image
                src="/illustrations/empty-governance.jpg"
                alt=""
                width={480}
                height={360}
                className="mb-5 h-auto w-full max-w-[190px] rounded-2xl object-contain shadow-xs"
              />
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No events found in this category
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Switch back to All Events to view the full TPYA community calendar.
              </p>
              <div className="mt-6">
                <Link
                  href={buildEventsHref(viewMode, "")}
                  className={ORANGE_CTA_CLASSES}
                >
                  View All Events
                </Link>
              </div>
            </div>
          )
        ) : viewMode === "calendar" ? (
          <EventsCalendarView
            events={allEvents.map((ev) => ({
              id: ev.id,
              slug: ev.slug,
              title: ev.title,
              description: ev.description,
              category: ev.category,
              venue: ev.venue,
              start_at: ev.start_at,
              end_at: ev.end_at,
              time_tbd: ev.time_tbd,
              venue_tbd: ev.venue_tbd,
              visibility: ev.visibility,
              organiser_name: ev.organiser_name,
              status: ev.status,
            }))}
            initialYear={initialYear}
            initialMonthIndex={initialMonthIndex}
          />
        ) : (
          <div className="space-y-8">
            <section aria-labelledby="upcoming-events-heading" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="upcoming-events-heading"
                  className="font-display text-xl font-bold text-[#1C4425]"
                >
                  Upcoming Events
                </h2>
                <p
                  role="status"
                  className="rounded-full bg-[#E5F0D5] px-3 py-1 text-xs font-bold text-[#1C4425]"
                >
                  {upcomingEvents.length}{" "}
                  {upcomingEvents.length === 1 ? "event" : "events"}
                </p>
              </div>

              {upcomingEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#F2C7B8] bg-[#FFF4EE]/70 px-5 py-8 text-center">
                  <Image
                    src="/illustrations/empty-governance.jpg"
                    alt=""
                    width={480}
                    height={360}
                    className="mb-4 h-auto w-full max-w-[160px] rounded-2xl object-contain"
                  />
                  <h3 className="font-display text-base font-bold text-[#1C4425]">
                    No upcoming events in this filter
                  </h3>
                  <p className="mt-1 max-w-md font-sans text-sm text-muted">
                    Review past events below or switch categories.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
                  <RevealGroup holdDelay={55}>
                    {upcomingEvents.map((ev) => (
                      <EventCard key={ev.id} event={ev} />
                    ))}
                  </RevealGroup>
                </div>
              )}
            </section>

            {pastEvents.length > 0 && (
              <section aria-labelledby="past-events-heading" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    id="past-events-heading"
                    className="font-display text-xl font-bold text-[#1C4425]"
                  >
                    Past &amp; Completed Events
                  </h2>
                  <span className="rounded-full bg-[#F1F8E7] px-3 py-1 text-xs font-bold text-muted">
                    {pastEvents.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
                  <RevealGroup holdDelay={55}>
                    {pastEvents.map((ev) => (
                      <EventCard key={ev.id} event={ev} />
                    ))}
                  </RevealGroup>
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
