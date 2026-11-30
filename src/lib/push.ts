import * as webpush from "web-push";
import { createClient } from "@/lib/supabase/server";

export const PUSH_TOPICS = [
  "announcements",
  "opportunities",
  "events",
  "marketplace",
  "messages",
  "system",
] as const;

export type PushTopic = (typeof PUSH_TOPICS)[number];
export type PushCategory = PushTopic | "membership";
export type PushBroadcastAudience =
  | "public"
  | "members"
  | "verified_members"
  | "members_only"
  | "officers"
  | "role";

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
  category?: PushCategory;
  tag?: string;
  urgent?: boolean;
}

export interface PushDispatchResult {
  sent: number;
  failed: number;
  deactivated: number;
  skipped?: boolean;
}

interface PushTargetRow {
  id: string;
  user_id: string | null;
  endpoint: string;
  p256dh: string;
  auth: string;
}

let vapidInitialized = false;

function getVapidConfig() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:secretariat@tpya.org.ng";

  return { publicKey, privateKey, subject };
}

export function isPushConfigured(): boolean {
  const { publicKey, privateKey } = getVapidConfig();
  return Boolean(publicKey && privateKey);
}

export function getPublicVapidKey(): string | null {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  return key ? key : null;
}

function ensureVapidDetails(): boolean {
  const { publicKey, privateKey, subject } = getVapidConfig();
  if (!publicKey || !privateKey) return false;
  if (!vapidInitialized) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidInitialized = true;
  }
  return true;
}

function normalizeUrl(raw?: string | null): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (trimmed.startsWith("/")) return trimmed;
  return "/";
}

async function dispatchToTargets(
  targets: PushTargetRow[],
  payload: PushNotificationPayload,
): Promise<PushDispatchResult> {
  if (!ensureVapidDetails()) {
    return { sent: 0, failed: 0, deactivated: 0, skipped: true };
  }

  if (targets.length === 0) {
    return { sent: 0, failed: 0, deactivated: 0 };
  }

  const serialized = JSON.stringify({
    title: payload.title.slice(0, 140),
    body: payload.body.slice(0, 320),
    url: normalizeUrl(payload.url),
    category: payload.category ?? "system",
    tag: payload.tag ?? `tpya-${payload.category ?? "system"}`,
    urgent: Boolean(payload.urgent),
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
  });

  let sent = 0;
  let failed = 0;
  const expiredIds: string[] = [];

  const BATCH_SIZE = 25;
  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    const batch = targets.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map((target) =>
        webpush.sendNotification(
          {
            endpoint: target.endpoint,
            keys: {
              p256dh: target.p256dh,
              auth: target.auth,
            },
          },
          serialized,
          {
            TTL: 60 * 60 * 24, // 24 hours
            urgency: payload.urgent || payload.category === "messages" ? "high" : "normal",
          },
        ),
      ),
    );

    results.forEach((result, idx) => {
      if (result.status === "fulfilled") {
        sent += 1;
      } else {
        failed += 1;
        const err = result.reason as { statusCode?: number; message?: string };
        const statusCode = err?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          const target = batch[idx];
          if (target?.id) expiredIds.push(target.id);
        }
      }
    });
  }

  let deactivated = 0;
  if (expiredIds.length > 0) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.rpc("deactivate_push_subscriptions", {
        p_subscription_ids: expiredIds,
        p_reason: "endpoint_expired_410",
        p_server_secret: process.env.PUSH_DISPATCH_SECRET ?? undefined,
      });
      deactivated = typeof data === "number" ? data : expiredIds.length;
    } catch (err) {
      console.error("Failed to deactivate expired push subscriptions:", err);
    }
  }

  return { sent, failed, deactivated };
}

/**
 * Send Web Push notifications to specific TPYA user IDs (e.g., buyer->seller message,
 * application approval, enquiry reply, targeted single-member notice).
 */
export async function sendPushToUsers({
  userIds,
  category = "system",
  payload,
}: {
  userIds: string[];
  category?: PushCategory;
  payload: PushNotificationPayload;
}): Promise<PushDispatchResult> {
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  if (uniqueIds.length === 0 || !isPushConfigured()) {
    return { sent: 0, failed: 0, deactivated: 0, skipped: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_push_targets_for_users", {
      p_user_ids: uniqueIds,
      p_category: category,
      p_server_secret: process.env.PUSH_DISPATCH_SECRET ?? undefined,
    });

    if (error) {
      console.error("Failed to resolve user push targets:", error.message);
      return { sent: 0, failed: 0, deactivated: 0 };
    }

    const targets = (data ?? []) as PushTargetRow[];
    return await dispatchToTargets(targets, {
      ...payload,
      category: payload.category ?? category,
    });
  } catch (err) {
    console.error("sendPushToUsers error:", err);
    return { sent: 0, failed: 0, deactivated: 0 };
  }
}

/**
 * Broadcast Web Push notifications to all eligible subscribed devices
 * (announcements, opportunities, events, or admin broadcasts).
 */
export async function sendPushBroadcast({
  category,
  audience = "public",
  targetRoleId = null,
  payload,
}: {
  category: PushCategory;
  audience?: PushBroadcastAudience;
  targetRoleId?: string | null;
  payload: PushNotificationPayload;
}): Promise<PushDispatchResult> {
  if (!isPushConfigured()) {
    return { sent: 0, failed: 0, deactivated: 0, skipped: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc(
      "get_push_targets_for_broadcast",
      {
        p_category: category,
        p_audience: audience,
        p_target_role_id: targetRoleId ?? undefined,
        p_server_secret: process.env.PUSH_DISPATCH_SECRET ?? undefined,
      },
    );

    if (error) {
      console.error("Failed to resolve broadcast push targets:", error.message);
      return { sent: 0, failed: 0, deactivated: 0 };
    }

    const targets = (data ?? []) as PushTargetRow[];
    return await dispatchToTargets(targets, {
      ...payload,
      category: payload.category ?? category,
    });
  } catch (err) {
    console.error("sendPushBroadcast error:", err);
    return { sent: 0, failed: 0, deactivated: 0 };
  }
}
