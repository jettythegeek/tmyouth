"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function rsvpToEventAction(
  eventId: string,
): Promise<{ ok: boolean; message: string }> {
  await requireAuth("/member/events");
  const supabase = await createClient();

  const { error } = await supabase.rpc("rsvp_to_event", {
    p_event_id: eventId,
  });

  if (error) {
    return {
      ok: false,
      message: error.message || "Unable to complete RSVP.",
    };
  }

  revalidatePath("/member/events");
  revalidatePath("/member/dashboard");
  return {
    ok: true,
    message: "RSVP confirmed! Your pass is now listed under Active RSVPs.",
  };
}

export async function cancelRsvpAction(
  registrationId: string,
): Promise<{ ok: boolean; message: string }> {
  const ctx = await requireAuth("/member/events");
  const supabase = await createClient();

  const { error } = await supabase
    .from("event_registrations")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
    })
    .eq("id", registrationId)
    .eq("user_id", ctx.user.id);

  if (error) {
    return {
      ok: false,
      message: error.message || "Unable to cancel RSVP.",
    };
  }

  revalidatePath("/member/events");
  revalidatePath("/member/dashboard");
  return {
    ok: true,
    message: "Your RSVP has been cancelled.",
  };
}
