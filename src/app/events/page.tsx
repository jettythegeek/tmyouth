import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  CalendarDays,
  ChevronRight,
  Clock,
  List,
  MapPin,
  Ticket,
} from "@/components/icons";
import { EventsCalendarView } from "@/components/events/EventsCalendarView";
import { PublicShell } from "@/components/layout/PublicShell";
import {
  Badge,
  buttonStyles,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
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
      className="tpya-stretched-card group flex flex-col justify-between overflow-hidden rounded-2xl border-[#DCE7D8] bg-white"
    >
      <div className="min-w-0">
        {event.cover_image_url && (
          <div className="h-32 w-full border-b border-[#DCE7D8] bg-[#F1F8E7] sm:h-40">
            <img
              src={event.cover_image_url}
              alt={event.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <CardHeader className="space-y-2 pb-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="forest"
              className="border-[#CFE4B8] bg-[#E5F0D5] text-[#1C4425]"
            >
              {categoryLabel}
            </Badge>
            {event.visibility === "members_only" && (
              <Badge variant="gold">Members Only</Badge>
            )}
            {isCompleted && <Badge variant="neutral">Completed</Badge>}
            {unconfirmedLabel && (
              <Badge variant="warning">{unconfirmedLabel}</Badge>
            )}
            {event.is_demo && <Badge variant="warning">Sample</Badge>}
          </div>
          <CardTitle className="text-base break-words text-[#1C4425] sm:text-lg">
            <Link href={`/events/${event.slug}`} className="card-link hover:underline">
              {event.title}
            </Link>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-2.5 pt-2">
          <p className="line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
            {event.description}
          </p>

          <div className="flex items-end justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted">
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-1.5 truncate">
                <Clock
                  className="size-3.5 shrink-0 text-[#B8350E]"
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-[#1C4425]">
                  {formatDateTime(event.start_at, { timeTbd: event.time_tbd })}
                </span>
              </p>
              <p className="flex items-center gap-1.5 truncate">
                <MapPin
                  className="size-3.5 shrink-0 text-[#1C4425]"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {event.venue_tbd
                    ? event.venue || "Venue unconfirmed"
                    : event.venue || "Trademore Estate, Ubani"}
                </span>
              </p>
            </div>

            <ChevronRight
              aria-hidden="true"
              className="size-4.5 shrink-0 text-[#1C4425] transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </div>
        </CardContent>
      </div>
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
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-3.5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Compact Mobile App Header / Desktop Hero */}
        <header className="relative overflow-hidden rounded-2xl bg-[#1C4425] px-4 py-3 text-white shadow-xs sm:rounded-3xl sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 hidden size-56 rounded-full bg-[#FEB835]/15 blur-2xl sm:block"
          />

          {/* Mobile 1-Row App Top Bar */}
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <h1 className="min-w-0 truncate font-display text-xl font-extrabold tracking-tight text-white">
              Events
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <div
                role="group"
                aria-label="Event view mode"
                className="inline-flex items-center gap-0.5 rounded-xl border border-white/20 bg-white/10 p-0.5"
              >
                <Link
                  href={buildEventsHref("list", category)}
                  aria-label="List view"
                  aria-current={viewMode === "list" ? "page" : undefined}
                  className={[
                    "inline-flex size-10 items-center justify-center rounded-lg transition-colors",
                    viewMode === "list"
                      ? "bg-[#D64215] text-white"
                      : "text-white/80 hover:bg-white/10",
                  ].join(" ")}
                >
                  <List className="size-4.5" aria-hidden="true" />
                </Link>
                <Link
                  href={buildEventsHref("calendar", category)}
                  aria-label="Calendar view"
                  aria-current={viewMode === "calendar" ? "page" : undefined}
                  className={[
                    "inline-flex size-10 items-center justify-center rounded-lg transition-colors",
                    viewMode === "calendar"
                      ? "bg-[#D64215] text-white"
                      : "text-white/80 hover:bg-white/10",
                  ].join(" ")}
                >
                  <CalendarDays className="size-4.5" aria-hidden="true" />
                </Link>
              </div>
              <Link
                href="/member/events"
                aria-label="My RSVPs and passes"
                className="inline-flex size-11 items-center justify-center rounded-xl bg-white/12 border border-white/20 text-white transition-colors hover:bg-white/20 focus-visible:outline-white"
              >
                <Ticket className="size-5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Desktop Hero */}
          <div className="relative hidden gap-6 sm:grid lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="min-w-0 space-y-3">
              <StickerBadge variant="lime" tilt="left">
                Community Calendar
              </StickerBadge>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white lg:text-4xl">
                Events &amp; Activities
              </h1>

              <p className="max-w-2xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
                Assemblies, sanitation days, sports tournaments, empowerment workshops,
                and community outreach across Abia State.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div
                  role="group"
                  aria-label="Event view mode"
                  className="inline-flex shrink-0 gap-1 rounded-full border border-white/20 bg-white/10 p-1"
                >
                  <Link
                    href={buildEventsHref("list", category)}
                    aria-current={viewMode === "list" ? "page" : undefined}
                    className={[
                      "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                      viewMode === "list"
                        ? "bg-[#D64215] text-white shadow-xs"
                        : "text-white hover:bg-white/15",
                    ].join(" ")}
                  >
                    <List className="size-4 shrink-0" aria-hidden="true" />
                    <span>List View</span>
                  </Link>
                  <Link
                    href={buildEventsHref("calendar", category)}
                    aria-current={viewMode === "calendar" ? "page" : undefined}
                    className={[
                      "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                      viewMode === "calendar"
                        ? "bg-[#D64215] text-white shadow-xs"
                        : "text-white hover:bg-white/15",
                    ].join(" ")}
                  >
                    <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                    <span>Calendar View</span>
                  </Link>
                </div>

                <Link
                  href="/member/events"
                  className={buttonStyles({
                    variant: "white",
                    pill: true,
                  })}
                >
                  <Calendar className="size-4 shrink-0" aria-hidden="true" />
                  <span>My RSVPs &amp; Passes</span>
                </Link>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="w-48 overflow-hidden rounded-2xl border border-white/15 bg-[#F1F8E7] p-2 shadow-sm">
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
            className="-mx-3 flex flex-nowrap items-center gap-2 overflow-x-auto snap-x snap-mandatory px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
          >
            <Link
              href={buildEventsHref(viewMode, "")}
              aria-current={!category ? "page" : undefined}
              className={[
                "snap-start shrink-0 inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-11 sm:px-4 sm:text-sm",
                !category
                  ? "border-[#D64215] bg-[#D64215] text-white shadow-xs"
                  : "border-[#DCE7D8] bg-white text-[#1C4425] hover:bg-[#F1F8E7]",
              ].join(" ")}
            >
              All
            </Link>
            {Object.entries(EVENT_CATEGORY_LABELS).map(([key, label]) => {
              const active = category === key;
              return (
                <Link
                  key={key}
                  href={buildEventsHref(viewMode, key)}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "snap-start shrink-0 inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-11 sm:px-4 sm:text-sm",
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
                className="mb-5 h-auto w-full max-w-[180px] rounded-2xl object-contain shadow-xs"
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
              <h2 className="font-display text-lg font-bold text-[#1C4425] sm:text-xl">
                No events found in this category
              </h2>
              <p className="mt-1.5 max-w-md font-sans text-sm leading-relaxed text-muted">
                Switch back to All Events to view the full TPYA community calendar.
              </p>
              <div className="mt-5">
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
          <div className="space-y-6">
            <section aria-labelledby="upcoming-events-heading" className="space-y-3">
              <h2
                id="upcoming-events-heading"
                className="font-display text-lg font-bold text-[#1C4425] sm:text-xl"
              >
                Upcoming Events
              </h2>

              {upcomingEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#F2C7B8] bg-[#FFF4EE]/70 px-5 py-6 text-center">
                  <p className="font-display text-base font-bold text-[#1C4425]">
                    No upcoming events in this filter
                  </p>
                  <p className="mt-1 font-sans text-xs text-muted sm:text-sm">
                    Review past events below or switch categories.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {upcomingEvents.map((ev) => (
                    <EventCard key={ev.id} event={ev} />
                  ))}
                </div>
              )}
            </section>

            {pastEvents.length > 0 && (
              <section aria-labelledby="past-events-heading" className="space-y-3">
                <h2
                  id="past-events-heading"
                  className="font-display text-lg font-bold text-[#1C4425] sm:text-xl"
                >
                  Past Events
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {pastEvents.map((ev) => (
                    <EventCard key={ev.id} event={ev} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
