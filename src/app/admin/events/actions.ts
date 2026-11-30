"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { sendPushBroadcast } from "@/lib/push";
import { eventSchema } from "@/lib/validators";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl, createAdminSlug } from "@/components/admin";

function parseEventForm(formData: FormData) {
  const rawCapacity = String(formData.get("capacity") ?? "").trim();
  return eventSchema.safeParse({
    title: formData.get("title"),
    category: formData.get("category"),
    description: formData.get("description"),
    venue: formData.get("venue") || "",
    start_at: formData.get("start_at"),
    end_at: formData.get("end_at") || "",
    time_tbd: formData.get("time_tbd") === "on",
    venue_tbd: formData.get("venue_tbd") === "on",
    capacity: rawCapacity ? Number(rawCapacity) : null,
    rsvp_deadline: formData.get("rsvp_deadline") || "",
    visibility: formData.get("visibility") || "public",
    organiser_name: formData.get("organiser_name") || "",
  });
}

export async function createEventAction(formData: FormData) {
  const ctx = await requirePermission("events.manage", { redirectOnDenied: false });
  const parsed = parseEventForm(formData);

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/events", {
        error: parsed.error.issues[0]?.message ?? "Invalid event fields.",
      }),
    );
  }

  const publishNow = formData.get("publish_now") === "on";
  const supabase = await createClient();
  const slug = createAdminSlug(parsed.data.title);
  const { data, error } = await supabase
    .from("events")
    .insert({
      slug,
      title: parsed.data.title,
      category: parsed.data.category,
      description: parsed.data.description,
      venue: parsed.data.venue || null,
      start_at: new Date(parsed.data.start_at).toISOString(),
      end_at: parsed.data.end_at
        ? new Date(parsed.data.end_at).toISOString()
        : null,
      time_tbd: parsed.data.time_tbd,
      venue_tbd: parsed.data.venue_tbd,
      capacity: parsed.data.capacity ?? null,
      rsvp_deadline: parsed.data.rsvp_deadline
        ? new Date(parsed.data.rsvp_deadline).toISOString()
        : null,
      visibility: parsed.data.visibility,
      organiser_name: parsed.data.organiser_name || null,
      status: publishNow ? "published" : "draft",
      is_demo: false,
      created_by: ctx.user.id,
      ...(publishNow ? { published_at: new Date().toISOString() } : {}),
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/events", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "event.created",
    entityType: "event",
    entityId: data?.id ?? null,
    summary: `Created event "${parsed.data.title}" (${publishNow ? "published" : "draft"})`,
  });

  if (publishNow) {
    await sendPushBroadcast({
      category: "events",
      audience:
        parsed.data.visibility === "members_only" ? "members_only" : "public",
      payload: {
        title: `New Event: ${parsed.data.title}`,
        body: parsed.data.venue
          ? `${parsed.data.venue} — ${parsed.data.description.slice(0, 140)}`
          : parsed.data.description.slice(0, 160),
        url: `/events/${slug}`,
        category: "events",
        tag: `tpya-event-${data?.id ?? slug}`,
      },
    });
  }

  revalidatePath("/admin/events");
  revalidatePath("/events");
  revalidatePath("/member/events");
  revalidatePath("/member/dashboard");
  redirect(
    buildAdminRedirectUrl("/admin/events", {
      success: `Event "${parsed.data.title}" created.`,
    }),
  );
}

export async function updateEventAction(formData: FormData) {
  const ctx = await requirePermission("events.manage", { redirectOnDenied: false });
  const id = String(formData.get("id") ?? "").trim();
  const parsed = parseEventForm(formData);

  if (!id || !parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/events", {
        error: parsed.success
          ? "Event ID is required."
          : parsed.error.issues[0]?.message ?? "Invalid event update.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("events")
    .update({
      title: parsed.data.title,
      category: parsed.data.category,
      description: parsed.data.description,
      venue: parsed.data.venue || null,
      start_at: new Date(parsed.data.start_at).toISOString(),
      end_at: parsed.data.end_at
        ? new Date(parsed.data.end_at).toISOString()
        : null,
      time_tbd: parsed.data.time_tbd,
      venue_tbd: parsed.data.venue_tbd,
      capacity: parsed.data.capacity ?? null,
      rsvp_deadline: parsed.data.rsvp_deadline
        ? new Date(parsed.data.rsvp_deadline).toISOString()
        : null,
      visibility: parsed.data.visibility,
      organiser_name: parsed.data.organiser_name || null,
    })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/events", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "event.updated",
    entityType: "event",
    entityId: id,
    summary: `Updated event "${parsed.data.title}"`,
  });

  revalidatePath("/admin/events");
  revalidatePath("/events");
  revalidatePath("/member/events");
  revalidatePath("/member/dashboard");
  redirect(
    buildAdminRedirectUrl("/admin/events", {
      success: "Event updated.",
    }),
  );
}

export async function transitionEventStatusAction(formData: FormData) {
  const ctx = await requirePermission("events.manage", { redirectOnDenied: false });
  const id = String(formData.get("id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (
    !id ||
    !["draft", "published", "cancelled", "completed", "archived"].includes(
      nextStatus,
    )
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/events", {
        error: "Invalid event status transition.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: updatedEvent, error } = await supabase
    .from("events")
    .update({
      status: nextStatus,
      ...(nextStatus === "published"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", id)
    .select("id, slug, title, description, venue, visibility")
    .maybeSingle();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/events", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `event.${nextStatus}`,
    entityType: "event",
    entityId: id,
    summary: `Marked event status as ${nextStatus}`,
  });

  if (nextStatus === "published" && updatedEvent) {
    await sendPushBroadcast({
      category: "events",
      audience:
        updatedEvent.visibility === "members_only" ? "members_only" : "public",
      payload: {
        title: `New Event: ${updatedEvent.title}`,
        body: updatedEvent.venue
          ? `${updatedEvent.venue} — ${updatedEvent.description.slice(0, 140)}`
          : updatedEvent.description.slice(0, 160),
        url: `/events/${updatedEvent.slug}`,
        category: "events",
        tag: `tpya-event-${updatedEvent.id}`,
      },
    });
  }

  revalidatePath("/admin/events");
  revalidatePath("/events");
  revalidatePath("/member/events");
  revalidatePath("/member/dashboard");
  redirect(
    buildAdminRedirectUrl("/admin/events", {
      success: `Event marked ${nextStatus}.`,
    }),
  );
}

export async function deleteEventAction(formData: FormData) {
  const ctx = await requirePermission("events.manage", {
    redirectOnDenied: false,
  });
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/events", { error: "Missing event ID." }),
    );
  }

  const supabase = await createClient();
  const { data: ev } = await supabase
    .from("events")
    .select("id, title, status")
    .eq("id", id)
    .maybeSingle();

  if (!ev) {
    redirect(
      buildAdminRedirectUrl("/admin/events", { error: "Event not found." }),
    );
  }

  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) {
    redirect(buildAdminRedirectUrl("/admin/events", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "event.deleted",
    entityType: "event",
    entityId: id,
    summary: `Deleted event "${ev.title}" (${ev.status})`,
  });

  revalidatePath("/admin/events");
  revalidatePath("/events");
  revalidatePath("/member/events");
  revalidatePath("/member/dashboard");
  redirect(
    buildAdminRedirectUrl("/admin/events", {
      success: `Event "${ev.title}" deleted.`,
    }),
  );
}
