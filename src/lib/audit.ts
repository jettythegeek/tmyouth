import { createClient } from "@/lib/supabase/server";
import { sendPushToUsers, type PushCategory } from "@/lib/push";
import type { Json } from "@/types/database";

export async function recordAuditLog({
  actorId,
  action,
  entityType,
  entityId = null,
  summary,
  metadata = {},
}: {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, Json | undefined>;
}) {
  const supabase = await createClient();
  const cleanMetadata: Record<string, Json> = {};
  for (const [k, v] of Object.entries(metadata)) {
    if (v !== undefined) cleanMetadata[k] = v;
  }

  const { error } = await supabase.from("audit_logs").insert({
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    summary,
    metadata: cleanMetadata,
  });

  if (error) {
    console.error("Failed to insert audit log:", error.message);
  }
}

export async function createNotification({
  userId,
  title,
  body,
  category = "system",
  linkUrl = null,
  sendPush = true,
}: {
  userId: string;
  title: string;
  body: string;
  category?: string;
  linkUrl?: string | null;
  sendPush?: boolean;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").insert({
    user_id: userId,
    title,
    body,
    category,
    link_url: linkUrl,
  });

  if (error) {
    console.error("Failed to create notification:", error.message);
  }

  if (sendPush) {
    const validCategories = new Set<PushCategory>([
      "announcements",
      "opportunities",
      "events",
      "marketplace",
      "messages",
      "membership",
      "system",
    ]);
    const pushCategory: PushCategory = validCategories.has(
      category as PushCategory,
    )
      ? (category as PushCategory)
      : "system";

    await sendPushToUsers({
      userIds: [userId],
      category: pushCategory,
      payload: {
        title,
        body,
        url: linkUrl || "/member/notifications",
        category: pushCategory,
      },
    });
  }
}
