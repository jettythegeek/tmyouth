import { Calendar, MapPin } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  EVENT_CATEGORY_LABELS,
  formatDateTime,
  isDeadlinePassed,
} from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { RevealGroup } from "@/components/animate-ui";
import {
  CancelRsvpButton,
  RsvpButton,
} from "@/components/member/EventRsvpControls";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
} from "@/components/ui";

export default async function MemberEventsPage() {
  const ctx = await requireAuth("/member/events");
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [{ data: myRegistrations }, { data: upcomingEvents }] = await Promise.all([
    supabase
      .from("event_registrations")
      .select(
        "id, event_id, status, registered_at, cancelled_at, checked_in_at, events (id, title, category, start_at, end_at, venue, venue_tbd, time_tbd, visibility, status)",
      )
      .eq("user_id", ctx.user.id)
      .order("registered_at", { ascending: false }),
    supabase
      .from("events")
      .select("*")
      .eq("status", "published")
      .gte("start_at", nowIso)
      .order("start_at", { ascending: true }),
  ]);

  const registrations = (myRegistrations ?? []).filter((r) => r.events !== null);
  const activeEventIds = new Set(
    registrations
      .filter((r) => r.status === "registered")
      .map((r) => r.event_id),
  );

  const cutoffMs = new Date(nowIso).getTime() - 86400000;
  const activeRegistrations = registrations.filter(
    (r) =>
      r.status === "registered" &&
      r.events!.status !== "completed" &&
      new Date(r.events!.start_at).getTime() >= cutoffMs,
  );
  const pastRegistrations = registrations.filter(
    (r) => !activeRegistrations.some((active) => active.id === r.id),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Events & RSVPs"
        description="View your active event passes, cancel RSVPs if plans change, and register for upcoming TPYA gatherings."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Events & RSVPs" },
        ]}
      />

      {/* Active RSVPs */}
      <section aria-labelledby="active-rsvps-heading" className="space-y-4">
        <h2
          id="active-rsvps-heading"
          className="font-display text-xl font-bold text-ink"
        >
          My Active RSVPs ({activeRegistrations.length})
        </h2>

        {activeRegistrations.length === 0 ? (
          <EmptyState
            icon={<Calendar className="size-6" />}
            title="No active event RSVPs"
            description="Tap One-Tap RSVP on any upcoming event below to reserve your spot."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <RevealGroup holdDelay={50}>
              {activeRegistrations.map((reg) => {
                const ev = reg.events!;
                return (
                  <Card key={reg.id} interactive>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="forest">
                          {EVENT_CATEGORY_LABELS[ev.category] ?? ev.category}
                        </Badge>
                      </div>
                      <StatusBadge
                        status={reg.checked_in_at ? "verified" : reg.status}
                        labelOverride={
                          reg.checked_in_at ? "Checked In" : "Registered"
                        }
                      />
                    </div>
                    <CardTitle className="pt-1">{ev.title}</CardTitle>
                    <CardDescription>
                      {formatDateTime(ev.start_at, { timeTbd: ev.time_tbd })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="inline-flex items-start gap-1.5 text-sm text-muted">
                      <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 break-words">
                        {ev.venue_tbd
                          ? "Venue to be confirmed"
                          : ev.venue || "Trademore Estate"}
                      </span>
                    </p>
                    <div>
                      <CancelRsvpButton registrationId={reg.id} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            </RevealGroup>
          </div>
        )}
      </section>

      {/* Upcoming Events */}
      <section aria-labelledby="upcoming-events-heading" className="space-y-4">
        <h2
          id="upcoming-events-heading"
          className="font-display text-xl font-bold text-ink"
        >
          Upcoming Events
        </h2>

        {!upcomingEvents || upcomingEvents.length === 0 ? (
          <EmptyState
            title="No upcoming published events"
            description="Check back soon for new community meetings, cleanups, sports events, and empowerment workshops."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <RevealGroup holdDelay={50}>
              {upcomingEvents.map((ev) => {
              const deadlinePassed = isDeadlinePassed(ev.rsvp_deadline);
              const needsVerification =
                ev.visibility === "members_only" && !ctx.isVerifiedMember;
              const disabledReason = deadlinePassed
                ? "RSVP deadline passed"
                : needsVerification
                  ? "Verified members only"
                  : null;

              return (
                <Card key={ev.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="forest">
                        {EVENT_CATEGORY_LABELS[ev.category] ?? ev.category}
                      </Badge>
                      {ev.visibility === "members_only" && (
                        <Badge variant="gold">Members Only</Badge>
                      )}
                    </div>
                    <CardTitle className="pt-1">{ev.title}</CardTitle>
                    <CardDescription>
                      {formatDateTime(ev.start_at, { timeTbd: ev.time_tbd })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-ink/90 line-clamp-3 leading-relaxed">
                      {ev.description}
                    </p>
                    <div className="space-y-1 text-xs text-muted">
                      <p className="inline-flex items-start gap-1.5">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 break-words">
                          {ev.venue_tbd
                            ? "Venue to be confirmed"
                            : ev.venue || "Trademore Estate"}
                        </span>
                      </p>
                      {ev.rsvp_deadline && (
                        <p>RSVP deadline: {formatDateTime(ev.rsvp_deadline)}</p>
                      )}
                      {ev.capacity && <p>Capacity: {ev.capacity} attendees</p>}
                    </div>

                    <RsvpButton
                      eventId={ev.id}
                      alreadyRegistered={activeEventIds.has(ev.id)}
                      disabledReason={disabledReason}
                    />
                  </CardContent>
                </Card>
              );
            })}
            </RevealGroup>
          </div>
        )}
      </section>

      {/* Past / Cancelled RSVPs */}
      {pastRegistrations.length > 0 && (
        <section aria-labelledby="past-rsvps-heading" className="space-y-3">
          <h2
            id="past-rsvps-heading"
            className="font-display text-lg font-bold text-ink"
          >
            Past &amp; Cancelled Registrations
          </h2>
          <ul className="space-y-2.5">
            {pastRegistrations.map((reg) => {
              const ev = reg.events!;
              return (
                <li
                  key={reg.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-display text-sm font-semibold text-ink">
                      {ev.title}
                    </p>
                    <p className="text-xs text-muted">
                      {formatDateTime(ev.start_at, { timeTbd: ev.time_tbd })}
                    </p>
                  </div>
                  <StatusBadge status={reg.status} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
