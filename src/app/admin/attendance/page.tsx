import { Download, UserCheck } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  FormField,
  ResponsiveTable,
  Select,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { updateAttendanceStatusAction } from "./actions";

export default async function AdminAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasAnyPermission(ctx.permissions, ["events.checkin", "events.manage"])) {
    return (
      <AccessDeniedPanel
        requiredPermission="events.checkin or events.manage"
        description="Managing event check-ins and exporting attendance lists requires events.checkin or events.manage."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const { data: events, error: eventsErr } = await supabase
    .from("events")
    .select("id, title, start_at, status")
    .order("start_at", { ascending: false });

  const requestedEventId = getSearchParamValue(sp.eventId);
  const selectedEvent =
    events?.find((e) => e.id === requestedEventId) ?? events?.[0] ?? null;

  const { data: registrations, error: regErr } = selectedEvent
    ? await supabase
        .from("event_registrations")
        .select("*")
        .eq("event_id", selectedEvent.id)
        .order("registered_at", { ascending: false })
    : { data: [], error: null };

  const memberIds = Array.from(
    new Set(
      (registrations ?? [])
        .map((r) => r.user_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const { data: profiles } =
    memberIds.length > 0
      ? await supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .in("id", memberIds)
      : { data: [] };

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Event Check-In & Attendance"
        description="Check in registered members and guests at events, mark no-shows, and export attendance rosters."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Attendance" },
        ]}
        badges={
          selectedEvent ? (
            <Badge variant="neutral">
              {registrations?.length ?? 0} registrations
            </Badge>
          ) : undefined
        }
        actions={
          selectedEvent ? (
            <a
              href={`/api/admin/export/attendance?eventId=${encodeURIComponent(selectedEvent.id)}`}
              className={buttonStyles({
                variant: "outline",
                size: "sm",
                className: "w-full sm:w-auto",
              })}
            >
              <Download className="size-4" aria-hidden="true" />
              <span>Export Attendance CSV</span>
            </a>
          ) : undefined
        }
        successMessage={successMessage}
        errorMessage={errorMessage || eventsErr?.message || regErr?.message}
      />

      {!events || events.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="size-6" />}
          title="No events available"
          description="Create or publish an event before managing attendance check-ins."
        />
      ) : (
        <>
          <Card>
            <CardContent className="p-4 sm:p-5">
              <form
                method="GET"
                action="/admin/attendance"
                className="flex flex-col gap-3 sm:flex-row sm:items-end"
              >
                <FormField
                  id="attendance-event"
                  label="Select Event"
                  className="flex-1"
                >
                  <Select
                    name="eventId"
                    defaultValue={selectedEvent?.id ?? ""}
                    options={events.map((e) => ({
                      value: e.id,
                      label: `${e.title} (${formatDateTime(e.start_at)})`,
                    }))}
                  />
                </FormField>
                <Button type="submit" className="w-full shrink-0 sm:w-auto">
                  Load Roster
                </Button>
              </form>
            </CardContent>
          </Card>

          {selectedEvent && (
            <ResponsiveTable
              caption={`Registrations for ${selectedEvent.title}`}
              data={registrations ?? []}
              getRowKey={(row) => row.id}
              emptyState={
                <EmptyState
                  title="No RSVPs recorded for this event yet"
                  description="Member and guest RSVPs will appear here for check-in."
                />
              }
              columns={[
                {
                  key: "attendee",
                  header: "Attendee",
                  render: (row) => {
                    const member = row.user_id
                      ? profileMap.get(row.user_id)
                      : null;
                    return (
                      <div className="min-w-0">
                        <p className="font-semibold text-ink break-words">
                          {member?.full_name || row.guest_name || "Guest"}
                        </p>
                        <p className="text-xs text-muted break-all">
                          {member
                            ? `Member ${member.membership_number ?? "Applicant"}`
                            : `Guest · ${row.guest_email ?? ""}`}
                        </p>
                      </div>
                    );
                  },
                },
                {
                  key: "status",
                  header: "Status",
                  render: (row) => <StatusBadge status={row.status} />,
                },
                {
                  key: "timing",
                  header: "Registered / Checked In",
                  render: (row) => (
                    <div className="text-xs text-muted">
                      <p>RSVP: {formatDateTime(row.registered_at)}</p>
                      {row.checked_in_at && (
                        <p>Checked in: {formatDateTime(row.checked_in_at)}</p>
                      )}
                    </div>
                  ),
                },
                {
                  key: "actions",
                  header: "Check-in Action",
                  render: (row) => (
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      {row.status !== "attended" && (
                        <form action={updateAttendanceStatusAction} className="w-full sm:w-auto">
                          <input
                            type="hidden"
                            name="registration_id"
                            value={row.id}
                          />
                          <input
                            type="hidden"
                            name="event_id"
                            value={selectedEvent.id}
                          />
                          <input
                            type="hidden"
                            name="next_status"
                            value="attended"
                          />
                          <ActionSubmitButton variant="primary" size="sm" className="w-full sm:w-auto">
                            Check In
                          </ActionSubmitButton>
                        </form>
                      )}
                      {row.status !== "no_show" && (
                        <form action={updateAttendanceStatusAction} className="w-full sm:w-auto">
                          <input
                            type="hidden"
                            name="registration_id"
                            value={row.id}
                          />
                          <input
                            type="hidden"
                            name="event_id"
                            value={selectedEvent.id}
                          />
                          <input
                            type="hidden"
                            name="next_status"
                            value="no_show"
                          />
                          <ActionSubmitButton variant="outline" size="sm" className="w-full sm:w-auto">
                            No-Show
                          </ActionSubmitButton>
                        </form>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </>
      )}
    </div>
  );
}
