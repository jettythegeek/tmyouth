"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasAnyPermission, requireAnyOfficer } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

export async function updateAttendanceStatusAction(formData: FormData) {
  const ctx = await requireAnyOfficer();
  if (!hasAnyPermission(ctx.permissions, ["events.checkin", "events.manage"])) {
    throw new Error("Forbidden: missing events.checkin or events.manage permission");
  }

  const registrationId = String(formData.get("registration_id") ?? "").trim();
  const eventId = String(formData.get("event_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (
    !registrationId ||
    !eventId ||
    !["attended", "no_show", "registered"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/attendance", {
        eventId,
        error: "Invalid attendance update.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("event_registrations")
    .update({
      status: nextStatus,
      checked_in_at:
        nextStatus === "attended" ? new Date().toISOString() : null,
      checked_in_by: nextStatus === "attended" ? ctx.user.id : null,
    })
    .eq("id", registrationId)
    .eq("event_id", eventId);

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/attendance", {
        eventId,
        error: error.message,
      }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `event_attendance.${nextStatus}`,
    entityType: "event_registration",
    entityId: registrationId,
    summary: `Marked event registration as ${nextStatus}`,
    metadata: { event_id: eventId },
  });

  revalidatePath("/admin/attendance");
  redirect(
    buildAdminRedirectUrl("/admin/attendance", {
      eventId,
      success: `Attendee marked ${nextStatus.replaceAll("_", " ")}.`,
    }),
  );
}
