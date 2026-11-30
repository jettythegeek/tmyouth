"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function markNotificationReadAction(
  notificationId: string,
): Promise<{ ok: boolean; message?: string }> {
  const ctx = await requireAuth("/member/notifications");
  const supabase = await createClient();

  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq("id", notificationId)
    .eq("user_id", ctx.user.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/member/notifications");
  revalidatePath("/member/dashboard");
  revalidatePath("/member", "layout");
  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<{
  ok: boolean;
  message?: string;
}> {
  const ctx = await requireAuth("/member/notifications");
  const supabase = await createClient();

  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq("user_id", ctx.user.id)
    .eq("is_read", false);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/member/notifications");
  revalidatePath("/member/dashboard");
  revalidatePath("/member", "layout");
  return { ok: true };
}
