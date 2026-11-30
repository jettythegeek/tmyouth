import Link from "next/link";
import { Calendar } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { EVENT_CATEGORY_LABELS, formatDateTime } from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  createEventAction,
  transitionEventStatusAction,
  updateEventAction,
} from "./actions";

function toLocalDatetimeInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "events.manage")) {
    return (
      <AccessDeniedPanel
        requiredPermission="events.manage"
        description="Creating, editing, publishing, and cancelling community events requires events.manage."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const { data: events, error } = await supabase
    .from("events")
    .select("*")
    .order("start_at", { ascending: false });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Events & Programmes Management"
        description="Create, edit, publish, or cancel community events, and manage venue/time TBD indicators and RSVP capacity."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Events" },
        ]}
        badges={<Badge variant="neutral">{events?.length ?? 0} events</Badge>}
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <Card>
        <CardHeader>
          <CardTitle>Create Event</CardTitle>
          <CardDescription>
            Clearly mark venue or time as TBD when event details are not yet finalised.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={createEventAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField id="ev-title" label="Event Title" required>
              <Input name="title" required placeholder="e.g. Trademore Youth Townhall" />
            </FormField>
            <FormField id="ev-cat" label="Category" required>
              <Select
                name="category"
                defaultValue="meeting"
                options={Object.entries(EVENT_CATEGORY_LABELS).map(
                  ([value, label]) => ({ value, label }),
                )}
              />
            </FormField>
            <FormField id="ev-start" label="Start Date & Time" required>
              <Input name="start_at" type="datetime-local" required />
            </FormField>
            <FormField id="ev-end" label="End Date & Time">
              <Input name="end_at" type="datetime-local" />
            </FormField>
            <FormField id="ev-venue" label="Venue">
              <Input name="venue" placeholder="e.g. Trademore Central Park" />
            </FormField>
            <FormField id="ev-cap" label="Capacity (Optional)">
              <Input name="capacity" type="number" min={1} placeholder="e.g. 150" />
            </FormField>
            <FormField id="ev-rsvp" label="RSVP Deadline (Optional)">
              <Input name="rsvp_deadline" type="datetime-local" />
            </FormField>
            <FormField id="ev-vis" label="Visibility">
              <Select
                name="visibility"
                defaultValue="public"
                options={[
                  { value: "public", label: "Public (Guests & Members)" },
                  { value: "members_only", label: "Verified Members Only" },
                ]}
              />
            </FormField>
            <FormField
              id="ev-org"
              label="Organiser / Committee"
              className="sm:col-span-2"
            >
              <Input name="organiser_name" placeholder="e.g. TPYA Executive Committee" />
            </FormField>
            <FormField
              id="ev-desc"
              label="Event Description"
              required
              className="sm:col-span-2"
            >
              <Textarea
                name="description"
                rows={3}
                required
                placeholder="Agenda, eligibility, and what attendees should expect..."
              />
            </FormField>
            <div className="flex flex-wrap gap-x-5 gap-y-2.5 sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" name="venue_tbd" className="size-4 shrink-0 accent-forest" />
                <span>Venue TBD</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" name="time_tbd" className="size-4 shrink-0 accent-forest" />
                <span>Time TBD</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" name="publish_now" className="size-4 shrink-0 accent-forest" />
                <span>Publish immediately</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <ActionSubmitButton pendingLabel="Creating event..." className="w-full sm:w-auto">
                Create Event
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {!events || events.length === 0 ? (
        <EmptyState
          icon={<Calendar className="size-6" />}
          title="No events created yet"
          description="Create your first community event above."
        />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <Card key={ev.id}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="break-words">{ev.title}</CardTitle>
                    <StatusBadge status={ev.status} />
                    <Badge variant="neutral">
                      {EVENT_CATEGORY_LABELS[ev.category] ?? ev.category}
                    </Badge>
                    <Badge variant="neutral">{ev.visibility}</Badge>
                    {ev.venue_tbd && <Badge variant="gold">Venue TBD</Badge>}
                    {ev.time_tbd && <Badge variant="gold">Time TBD</Badge>}
                  </div>
                  <CardDescription>
                    {formatDateTime(ev.start_at, { timeTbd: ev.time_tbd })} ·{" "}
                    {ev.venue || "Venue pending"}
                    {ev.capacity ? ` · Capacity ${ev.capacity}` : ""}
                  </CardDescription>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link
                    href={`/admin/attendance?eventId=${ev.id}`}
                    className={buttonStyles({ variant: "outline", size: "sm" })}
                  >
                    Check-in List
                  </Link>
                  {ev.status !== "published" && (
                    <form action={transitionEventStatusAction}>
                      <input type="hidden" name="id" value={ev.id} />
                      <input type="hidden" name="next_status" value="published" />
                      <ActionSubmitButton variant="primary" size="sm">
                        Publish
                      </ActionSubmitButton>
                    </form>
                  )}
                  {ev.status === "published" && (
                    <>
                      <form action={transitionEventStatusAction}>
                        <input type="hidden" name="id" value={ev.id} />
                        <input type="hidden" name="next_status" value="completed" />
                        <ActionSubmitButton variant="secondary" size="sm">
                          Complete
                        </ActionSubmitButton>
                      </form>
                      <form action={transitionEventStatusAction}>
                        <input type="hidden" name="id" value={ev.id} />
                        <input type="hidden" name="next_status" value="cancelled" />
                        <ActionSubmitButton variant="danger" size="sm">
                          Cancel
                        </ActionSubmitButton>
                      </form>
                    </>
                  )}
                </div>
              </CardHeader>

              <CardContent>
                <form
                  action={updateEventAction}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas p-4 md:grid-cols-2"
                >
                  <input type="hidden" name="id" value={ev.id} />
                  <FormField id={`ev-title-${ev.id}`} label="Title" required>
                    <Input name="title" defaultValue={ev.title} required />
                  </FormField>
                  <FormField id={`ev-cat-${ev.id}`} label="Category">
                    <Select
                      name="category"
                      defaultValue={ev.category}
                      options={Object.entries(EVENT_CATEGORY_LABELS).map(
                        ([value, label]) => ({ value, label }),
                      )}
                    />
                  </FormField>
                  <FormField id={`ev-start-${ev.id}`} label="Start" required>
                    <Input
                      name="start_at"
                      type="datetime-local"
                      defaultValue={toLocalDatetimeInput(ev.start_at)}
                      required
                    />
                  </FormField>
                  <FormField id={`ev-end-${ev.id}`} label="End">
                    <Input
                      name="end_at"
                      type="datetime-local"
                      defaultValue={toLocalDatetimeInput(ev.end_at)}
                    />
                  </FormField>
                  <FormField id={`ev-venue-${ev.id}`} label="Venue">
                    <Input name="venue" defaultValue={ev.venue ?? ""} />
                  </FormField>
                  <FormField id={`ev-cap-${ev.id}`} label="Capacity">
                    <Input
                      name="capacity"
                      type="number"
                      min={1}
                      defaultValue={ev.capacity ?? ""}
                    />
                  </FormField>
                  <FormField id={`ev-vis-${ev.id}`} label="Visibility">
                    <Select
                      name="visibility"
                      defaultValue={ev.visibility}
                      options={[
                        { value: "public", label: "Public" },
                        { value: "members_only", label: "Verified Members Only" },
                      ]}
                    />
                  </FormField>
                  <FormField id={`ev-org-${ev.id}`} label="Organiser">
                    <Input
                      name="organiser_name"
                      defaultValue={ev.organiser_name ?? ""}
                    />
                  </FormField>
                  <FormField
                    id={`ev-desc-${ev.id}`}
                    label="Description"
                    required
                    className="md:col-span-2"
                  >
                    <Textarea
                      name="description"
                      rows={2}
                      defaultValue={ev.description}
                      required
                    />
                  </FormField>
                  <div className="flex flex-wrap gap-x-5 gap-y-2.5 md:col-span-2">
                    <label className="inline-flex items-center gap-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        name="venue_tbd"
                        defaultChecked={ev.venue_tbd}
                        className="size-4 shrink-0 accent-forest"
                      />
                      <span>Venue TBD</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        name="time_tbd"
                        defaultChecked={ev.time_tbd}
                        className="size-4 shrink-0 accent-forest"
                      />
                      <span>Time TBD</span>
                    </label>
                  </div>
                  <div className="md:col-span-2">
                    <ActionSubmitButton
                      variant="secondary"
                      size="sm"
                      className="w-full sm:w-auto"
                    >
                      Save Event Changes
                    </ActionSubmitButton>
                  </div>
                </form>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
