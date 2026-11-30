"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { motionTokens, useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
} from "@/components/icons";
import {
  Badge,
  Button,
  buttonStyles,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/ui";
import { EVENT_CATEGORY_LABELS, formatDateTime } from "@/lib/format";

export interface CalendarEventItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  venue: string | null;
  start_at: string;
  end_at: string | null;
  time_tbd: boolean;
  venue_tbd: boolean;
  visibility: string;
  organiser_name: string | null;
  status: string;
}

export interface EventsCalendarViewProps {
  events: CalendarEventItem[];
  initialYear: number;
  initialMonthIndex: number;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function makeDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function EventsCalendarView({
  events,
  initialYear,
  initialMonthIndex,
}: EventsCalendarViewProps) {
  const reduce = useShouldReduceMotion();
  const [viewYear, setViewYear] = React.useState(initialYear);
  const [viewMonth, setViewMonth] = React.useState(initialMonthIndex);
  const [monthDir, setMonthDir] = React.useState<1 | -1>(1);
  const [selectedDateKey, setSelectedDateKey] = React.useState<string | null>(null);

  const eventsByDay = React.useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const ev of events) {
      const key = toLocalDateKey(ev.start_at);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const monthLabel = new Intl.DateTimeFormat("en-NG", {
    month: "long",
    year: "numeric",
  }).format(new Date(viewYear, viewMonth, 1));

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const monthEvents = React.useMemo(
    () => events.filter((ev) => toLocalDateKey(ev.start_at).startsWith(monthPrefix)),
    [events, monthPrefix],
  );

  const selectedDayEvents = selectedDateKey
    ? eventsByDay.get(selectedDateKey) ?? []
    : [];

  const goPrevMonth = () => {
    setMonthDir(-1);
    setSelectedDateKey(null);
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setMonthDir(1);
    setSelectedDateKey(null);
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToMonth = (isoDate: string) => {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return;
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDateKey(toLocalDateKey(isoDate));
  };

  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, idx) => idx + 1),
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const displayedEvents = selectedDateKey ? selectedDayEvents : monthEvents;

  return (
    <div className="space-y-6">
      <section
        aria-label={`Calendar for ${monthLabel}`}
        className="overflow-hidden rounded-2xl border border-border bg-surface p-2.5 sm:p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Previous month"
              onClick={goPrevMonth}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Prev</span>
            </Button>

            <h2 className="font-display text-lg font-bold text-ink sm:text-xl text-center">
              {monthLabel}
            </h2>

            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Next month"
              onClick={goNextMonth}
            >
              <span className="sr-only sm:not-sr-only">Next</span>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>

          {events.length > 0 && (
            <div className="-mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-1 sm:pb-0">
              {events.slice(0, 4).map((ev) => {
                const label = new Intl.DateTimeFormat("en-NG", {
                  month: "short",
                  year: "numeric",
                }).format(new Date(ev.start_at));
                return (
                  <button
                    key={`jump-${ev.id}`}
                    type="button"
                    onClick={() => jumpToMonth(ev.start_at)}
                    className="shrink-0 min-h-11 rounded-full border border-border bg-soft/70 px-3 text-xs font-semibold text-forest hover:bg-soft cursor-pointer whitespace-nowrap"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] sm:text-xs font-semibold uppercase tracking-normal sm:tracking-wide text-muted">
          {WEEKDAYS.map((day) => (
            <div key={day} className="min-w-0 py-1.5">
              <span className="sm:hidden">{day.slice(0, 2)}</span>
              <span className="hidden sm:inline">{day}</span>
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={monthPrefix}
            initial={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, x: monthDir * motionTokens.shift.tabs }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, x: monthDir * -motionTokens.shift.tabs }
            }
            transition={
              reduce
                ? { duration: 0.1 }
                : { duration: 0.2, ease: motionTokens.ease.out }
            }
            className="grid grid-cols-7 gap-1 sm:gap-1.5"
          >
          {cells.map((day, idx) => {
            if (day === null) {
              return (
                <div
                  key={`empty-${idx}`}
                  aria-hidden="true"
                  className="min-h-11 rounded-xl bg-canvas/40"
                />
              );
            }

            const dateKey = makeDateKey(viewYear, viewMonth, day);
            const dayEvents = eventsByDay.get(dateKey) ?? [];
            const hasEvents = dayEvents.length > 0;
            const isSelected = selectedDateKey === dateKey;

            return (
              <button
                key={dateKey}
                type="button"
                data-compact-grid="true"
                aria-pressed={isSelected}
                aria-label={`${day} ${monthLabel}${
                  hasEvents
                    ? `, ${dayEvents.length} ${dayEvents.length === 1 ? "event" : "events"}`
                    : ""
                }`}
                onClick={() =>
                  setSelectedDateKey((prev) => (prev === dateKey ? null : dateKey))
                }
                className={[
                  "flex min-h-11 min-w-0 w-full flex-col items-center justify-center gap-0.5 rounded-xl border p-0.5 text-xs font-semibold transition-colors cursor-pointer sm:min-h-14 sm:gap-1 sm:p-1 sm:text-sm",
                  isSelected
                    ? "border-forest bg-forest text-white shadow-xs"
                    : hasEvents
                      ? "border-forest/40 bg-soft text-forest-dark hover:bg-[#dfeadd]"
                      : "border-border/70 bg-surface text-ink hover:bg-canvas",
                ].join(" ")}
              >
                <span>{day}</span>
                {hasEvents && (
                  <span className="flex items-center gap-0.5" aria-hidden="true">
                    <span
                      className={[
                        "size-1.5 rounded-full",
                        isSelected ? "bg-gold" : "bg-forest",
                      ].join(" ")}
                    />
                    {dayEvents.length > 1 && (
                      <span className="text-[10px] leading-none">
                        +{dayEvents.length - 1}
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
          </motion.div>
        </AnimatePresence>
      </section>

      <section aria-live="polite" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-ink">
            {selectedDateKey
              ? `Events on ${new Intl.DateTimeFormat("en-NG", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }).format(new Date(`${selectedDateKey}T00:00:00`))}`
              : `Events in ${monthLabel}`}
          </h3>
          {selectedDateKey && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSelectedDateKey(null)}
            >
              Show all in {monthLabel}
            </Button>
          )}
        </div>

        {displayedEvents.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon className="size-6" />}
            title={
              selectedDateKey
                ? "No events scheduled on this date"
                : `No events scheduled in ${monthLabel}`
            }
            description="Select a highlighted date on the calendar or switch months to browse upcoming community activities."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {displayedEvents.map((ev) => {
              const categoryLabel =
                EVENT_CATEGORY_LABELS[ev.category] ?? ev.category;
              const unconfirmedLabel =
                ev.venue_tbd && ev.time_tbd
                  ? "Venue & time unconfirmed"
                  : ev.venue_tbd
                    ? "Venue unconfirmed"
                    : ev.time_tbd
                      ? "Time unconfirmed"
                      : null;

              return (
                <Card key={ev.id} interactive className="flex flex-col justify-between">
                  <div>
                    <CardHeader>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="info">{categoryLabel}</Badge>
                        {ev.visibility === "members_only" && (
                          <Badge variant="gold">Members Only</Badge>
                        )}
                        {unconfirmedLabel && (
                          <Badge variant="warning">{unconfirmedLabel}</Badge>
                        )}
                      </div>
                      <CardTitle className="mt-2">{ev.title}</CardTitle>
                    </CardHeader>

                    <CardContent className="space-y-2.5 pt-3 text-sm text-muted">
                      <p className="line-clamp-2 leading-relaxed">{ev.description}</p>
                      <div className="flex items-start gap-2">
                        <Clock
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>
                          {formatDateTime(ev.start_at, { timeTbd: ev.time_tbd })}
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin
                          className="mt-0.5 size-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>
                          {ev.venue_tbd
                            ? ev.venue || "Venue & time unconfirmed"
                            : ev.venue || "Trademore Estate"}
                        </span>
                      </div>
                    </CardContent>
                  </div>

                  <CardFooter>
                    <Link
                      href={`/events/${ev.slug}`}
                      className={buttonStyles({ variant: "primary", fullWidth: true })}
                    >
                      View Details &amp; RSVP
                    </Link>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
