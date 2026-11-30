import { NextRequest, NextResponse } from "next/server";
import { getCurrentMemberContext, hasAnyPermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildCsvDocument } from "@/components/admin/admin-utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ctx = await getCurrentMemberContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasAnyPermission(ctx.permissions, ["events.checkin", "events.manage"])) {
    return NextResponse.json(
      { error: "Forbidden: missing events.checkin or events.manage permission" },
      { status: 403 },
    );
  }

  const eventId = request.nextUrl.searchParams.get("eventId")?.trim() ?? "";
  if (!eventId) {
    return NextResponse.json(
      { error: "eventId query parameter is required" },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const [{ data: event }, { data: registrations, error }] = await Promise.all([
    supabase
      .from("events")
      .select("id, title, slug")
      .eq("id", eventId)
      .maybeSingle(),
    supabase
      .from("event_registrations")
      .select("*")
      .eq("event_id", eventId)
      .order("registered_at", { ascending: true }),
  ]);

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const userIds = Array.from(
    new Set(
      (registrations ?? [])
        .map((r) => r.user_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const { data: profiles } =
    userIds.length > 0
      ? await supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .in("id", userIds)
      : { data: [] };

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const headers = [
    "Event Title",
    "Attendee Type",
    "Full Name",
    "Membership Number",
    "Guest Email",
    "Guest Phone",
    "Status",
    "Registered At",
    "Checked In At",
  ];

  const rows = (registrations ?? []).map((reg) => {
    const member = reg.user_id ? profileMap.get(reg.user_id) : null;
    return [
      event.title,
      member ? "Member" : "Guest",
      member?.full_name ?? reg.guest_name ?? "",
      member?.membership_number ?? "",
      reg.guest_email ?? "",
      reg.guest_phone ?? "",
      reg.status,
      reg.registered_at,
      reg.checked_in_at ?? "",
    ];
  });

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "event_attendance.csv_exported",
    entityType: "event",
    entityId: event.id,
    summary: `Exported ${rows.length} attendance records for "${event.title}"`,
    metadata: { event_id: event.id, row_count: rows.length },
  });

  const csv = buildCsvDocument(headers, rows);
  const safeSlug = (event.slug || "event").replace(/[^a-z0-9-]/gi, "-");
  const filename = `tpya-attendance-${safeSlug}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
