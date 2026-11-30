"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { sendPushBroadcast, sendPushToUsers } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const broadcastSchema = z.object({
  target_type: z.enum([
    "all_push_subscribers",
    "verified_members",
    "role",
    "single_member",
  ]),
  target_role_id: z.string().uuid().optional().or(z.literal("")),
  target_user_id: z.string().uuid().optional().or(z.literal("")),
  category: z.enum([
    "system",
    "announcements",
    "opportunities",
    "events",
    "marketplace",
    "membership",
  ]),
  title: z.string().trim().min(3, "Notification title is required.").max(140),
  body: z.string().trim().min(5, "Notification message is required.").max(1000),
  link_url: z.string().trim().max(240).optional().or(z.literal("")),
});

export async function sendTargetedNotificationAction(formData: FormData) {
  const ctx = await requirePermission("notifications.send", {
    redirectOnDenied: false,
  });

  const parsed = broadcastSchema.safeParse({
    target_type: formData.get("target_type"),
    target_role_id: formData.get("target_role_id") || "",
    target_user_id: formData.get("target_user_id") || "",
    category: formData.get("category") || "system",
    title: formData.get("title"),
    body: formData.get("body"),
    link_url: formData.get("link_url") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/notifications", {
        error: parsed.error.issues[0]?.message ?? "Invalid notification fields.",
      }),
    );
  }

  const supabase = await createClient();
  let recipientIds: string[] = [];

  if (
    parsed.data.target_type === "verified_members" ||
    parsed.data.target_type === "all_push_subscribers"
  ) {
    const { data } = await supabase
      .from("member_profiles")
      .select("id")
      .eq("membership_status", "verified");
    recipientIds = (data ?? []).map((r) => r.id);
  } else if (parsed.data.target_type === "role") {
    if (!parsed.data.target_role_id) {
      redirect(
        buildAdminRedirectUrl("/admin/notifications", {
          error: "Select a target role.",
        }),
      );
    }
    const { data } = await supabase
      .from("role_assignments")
      .select("user_id")
      .eq("role_id", parsed.data.target_role_id)
      .is("revoked_at", null);
    recipientIds = Array.from(new Set((data ?? []).map((r) => r.user_id)));
  } else {
    if (!parsed.data.target_user_id) {
      redirect(
        buildAdminRedirectUrl("/admin/notifications", {
          error: "Select a recipient member.",
        }),
      );
    }
    recipientIds = [parsed.data.target_user_id];
  }

  if (
    recipientIds.length === 0 &&
    parsed.data.target_type !== "all_push_subscribers"
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/notifications", {
        error: "No eligible recipients matched your selected target.",
      }),
    );
  }

  if (recipientIds.length > 0) {
    const rows = recipientIds.map((userId) => ({
      user_id: userId,
      title: parsed.data.title,
      body: parsed.data.body,
      category: parsed.data.category,
      link_url: parsed.data.link_url || null,
    }));

    const { error } = await supabase.from("notifications").insert(rows);
    if (error) {
      redirect(
        buildAdminRedirectUrl("/admin/notifications", { error: error.message }),
      );
    }
  }

  const pushPayload = {
    title: parsed.data.title,
    body: parsed.data.body,
    url: parsed.data.link_url || "/member/notifications",
    category: parsed.data.category,
  };

  const pushResult =
    parsed.data.target_type === "all_push_subscribers"
      ? await sendPushBroadcast({
          category: parsed.data.category,
          audience: "public",
          payload: pushPayload,
        })
      : parsed.data.target_type === "verified_members"
        ? await sendPushBroadcast({
            category: parsed.data.category,
            audience: "verified_members",
            payload: pushPayload,
          })
        : parsed.data.target_type === "role"
          ? await sendPushBroadcast({
              category: parsed.data.category,
              audience: "role",
              targetRoleId: parsed.data.target_role_id || null,
              payload: pushPayload,
            })
          : await sendPushToUsers({
              userIds: recipientIds,
              category: parsed.data.category,
              payload: pushPayload,
            });

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "notifications.broadcast_sent",
    entityType: "notification",
    summary: `Sent "${parsed.data.title}" to ${recipientIds.length} member(s) and ${pushResult.sent} push device(s) (${parsed.data.target_type})`,
    metadata: {
      target_type: parsed.data.target_type,
      recipient_count: recipientIds.length,
      push_devices_sent: pushResult.sent,
      category: parsed.data.category,
    },
  });

  revalidatePath("/admin/notifications");
  redirect(
    buildAdminRedirectUrl("/admin/notifications", {
      success: `Dispatched to ${recipientIds.length} member inbox(es) and ${pushResult.sent} subscribed push device(s).`,
    }),
  );
}
