import Link from "next/link";
import { Download, Search, UserCheck } from "@/components/icons";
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
  Input,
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
  const searchQ = getSearchParamValue(sp.q).trim().toLowerCase();
  const statusFilter = getSearchParamValue(sp.status, "all");

  const supabase = await createClient();
  const { data: events, error: eventsErr } = await supabase
    .from("events")
    .select("id, title, start_at, status, capacity")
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

  const allRegs = registrations ?? [];
  const totalCount = allRegs.length;
  const attendedCount = allRegs.filter((r) => r.status === "attended").length;
  const registeredCount = allRegs.filter((r) => r.status === "registered").length;
  const noShowCount = allRegs.filter((r) => r.status === "no_show").length;

  const filteredRegs = allRegs.filter((row) => {
    if (statusFilter !== "all" && row.status !== statusFilter) return false;
    if (!searchQ) return true;
    const member = row.user_id ? profileMap.get(row.user_id) : null;
    const haystack = [
      member?.full_name ?? "",
      member?.membership_number ?? "",
      row.guest_name ?? "",
      row.guest_email ?? "",
      row.guest_phone ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(searchQ);
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Event Check-In & Attendance"
        description="Search attendees by name or TPYA ID, check in registered members and guests, mark no-shows, and export attendance rosters."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Attendance" },
        ]}
        badges={
          selectedEvent ? (
            <>
              <Badge variant="neutral" className="bg-white/10 text-white">
                {totalCount} total RSVPs
              </Badge>
              <Badge variant="forest" className="bg-[#93D35C]/20 text-white">
                {attendedCount} checked in
              </Badge>
            </>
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
                className="grid grid-cols-1 gap-3 md:grid-cols-4 md:items-end"
              >
                <FormField
                  id="attendance-event"
                  label="Select Event"
                  className="md:col-span-2"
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
                <FormField id="attendance-search" label="Find Attendee / ID">
                  <Input
                    name="q"
                    defaultValue={getSearchParamValue(sp.q)}
                    placeholder="Name, TPYA-000..., email..."
                  />
                </FormField>
                <FormField id="attendance-status" label="Status Filter">
                  <Select
                    name="status"
                    defaultValue={statusFilter}
                    options={[
                      { value: "all", label: "All Statuses" },
                      { value: "registered", label: "Registered" },
                      { value: "attended", label: "Checked In" },
                      { value: "no_show", label: "No-Show" },
                    ]}
                  />
                </FormField>
                <div className="flex gap-2 md:col-span-4">
                  <Button type="submit" className="w-full sm:w-auto">
                    <Search className="size-4" aria-hidden="true" />
                    <span>Load / Filter Roster</span>
                  </Button>
                  {(searchQ || statusFilter !== "all") && selectedEvent && (
                    <Link
                      href={`/admin/attendance?eventId=${encodeURIComponent(selectedEvent.id)}`}
                      className={buttonStyles({ variant: "outline" })}
                    >
                      Clear Filter
                    </Link>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          {selectedEvent && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-semibold uppercase text-muted">
                    Total RSVPs
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#1C4425]">
                    {totalCount}
                    {selectedEvent.capacity
                      ? ` / ${selectedEvent.capacity}`
                      : ""}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-semibold uppercase text-muted">
                    Checked In
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#14532d]">
                    {attendedCount}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-semibold uppercase text-muted">
                    Awaiting Check-In
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {registeredCount}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-semibold uppercase text-muted">
                    No-Show
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#991b1b]">
                    {noShowCount}
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {selectedEvent && (
            <ResponsiveTable
              caption={`Registrations for ${selectedEvent.title}`}
              data={filteredRegs}
              getRowKey={(row) => row.id}
              emptyState={
                <EmptyState
                  title="No matching registrations"
                  description="No attendee records match your current event or search filter."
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
                          {member ? (
                            <Link
                              href={`/admin/members/${member.id}`}
                              className="hover:text-forest hover:underline"
                            >
                              {member.full_name || "Member"}
                            </Link>
                          ) : (
                            row.guest_name || "Guest"
                          )}
                        </p>
                        <p className="text-xs text-muted break-all">
                          {member
                            ? `Member ${member.membership_number ?? ""}`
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
                        <form
                          action={updateAttendanceStatusAction}
                          className="w-full sm:w-auto"
                        >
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
                          <ActionSubmitButton
                            variant="primary"
                            size="sm"
                            className="w-full sm:w-auto"
                          >
                            Check In
                          </ActionSubmitButton>
                        </form>
                      )}
                      {row.status !== "no_show" && (
                        <form
                          action={updateAttendanceStatusAction}
                          className="w-full sm:w-auto"
                        >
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
                          <ActionSubmitButton
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto"
                          >
                            No-Show
                          </ActionSubmitButton>
                        </form>
                      )}
                      {row.status !== "registered" && (
                        <form
                          action={updateAttendanceStatusAction}
                          className="w-full sm:w-auto"
                        >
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
                            value="registered"
                          />
                          <ActionSubmitButton
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto"
                          >
                            Reset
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
