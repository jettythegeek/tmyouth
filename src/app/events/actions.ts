"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { guestRsvpSchema } from "@/lib/validators";

export interface EventRsvpActionState {
  ok: boolean;
  message: string;
  registered?: boolean;
  fieldErrors?: Record<string, string>;
}

const memberRsvpSchema = z.object({
  event_id: z.string().uuid("Invalid event identifier."),
  slug: z.string().trim().min(1).max(200),
});

export async function rsvpToEventAction(
  _prevState: EventRsvpActionState | null,
  formData: FormData,
): Promise<EventRsvpActionState> {
  const eventId = String(formData.get("event_id") ?? "");
  const slug = String(formData.get("slug") ?? "").trim();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const parsedMember = memberRsvpSchema.safeParse({ event_id: eventId, slug });
    if (!parsedMember.success) {
      return { ok: false, message: "Invalid event RSVP request." };
    }

    const { error } = await supabase.rpc("rsvp_to_event", {
      p_event_id: parsedMember.data.event_id,
    });

    if (error) {
      return {
        ok: false,
        message: error.message || "Unable to complete your RSVP right now.",
      };
    }

    revalidatePath("/events");
    revalidatePath(`/events/${parsedMember.data.slug}`);
    revalidatePath("/member");

    return {
      ok: true,
      registered: true,
      message: "You are registered for this event!",
    };
  }

  const guestName = String(formData.get("guest_name") ?? "");
  const guestEmail = String(formData.get("guest_email") ?? "");
  const guestPhone = String(formData.get("guest_phone") ?? "");

  const parsedGuest = guestRsvpSchema.safeParse({
    event_id: eventId,
    guest_name: guestName,
    guest_email: guestEmail,
    guest_phone: guestPhone,
  });

  if (!parsedGuest.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsedGuest.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      message: "Please check your RSVP details before submitting.",
      fieldErrors,
    };
  }

  const { error } = await supabase.rpc("rsvp_to_event", {
    p_event_id: parsedGuest.data.event_id,
    p_guest_name: parsedGuest.data.guest_name,
    p_guest_email: parsedGuest.data.guest_email,
    p_guest_phone: parsedGuest.data.guest_phone || undefined,
  });

  if (error) {
    return {
      ok: false,
      message: error.message || "Unable to complete your guest RSVP right now.",
    };
  }

  if (slug) {
    revalidatePath("/events");
    revalidatePath(`/events/${slug}`);
  }

  return {
    ok: true,
    registered: true,
    message: `RSVP confirmed for ${parsedGuest.data.guest_name}!`,
  };
}

export async function cancelRsvpAction(
  eventId: string,
  slug: string,
): Promise<EventRsvpActionState> {
  const parsed = memberRsvpSchema.safeParse({ event_id: eventId, slug });
  if (!parsed.success) {
    return { ok: false, message: "Invalid event identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      message: "Please sign in to manage your event registration.",
    };
  }

  const { error } = await supabase
    .from("event_registrations")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
    })
    .eq("event_id", parsed.data.event_id)
    .eq("user_id", user.id)
    .eq("status", "registered");

  if (error) {
    return {
      ok: false,
      message: "Could not cancel your RSVP right now. Please try again.",
    };
  }

  revalidatePath("/events");
  revalidatePath(`/events/${parsed.data.slug}`);
  revalidatePath("/member");

  return {
    ok: true,
    registered: false,
    message: "Your RSVP has been cancelled.",
  };
}
