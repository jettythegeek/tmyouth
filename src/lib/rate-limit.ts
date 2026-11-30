import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

const memoryBuckets = new Map<string, number[]>();

export async function getClientIpHash(): Promise<string> {
  try {
    const hdrs = await headers();
    const forwarded = hdrs.get("x-forwarded-for");
    const ip =
      forwarded?.split(",")[0]?.trim() ||
      hdrs.get("x-real-ip") ||
      "local-client";
    return createHash("sha256").update(`tpya:${ip}`).digest("hex");
  } catch {
    return createHash("sha256").update("tpya:unknown").digest("hex");
  }
}

export function checkMemoryRateLimit(
  key: string,
  maxRequests = 5,
  windowMs = 15 * 60 * 1000,
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const timestamps = (memoryBuckets.get(key) ?? []).filter(
    (t) => now - t < windowMs,
  );
  if (timestamps.length >= maxRequests) {
    memoryBuckets.set(key, timestamps);
    return { allowed: false, remaining: 0 };
  }
  timestamps.push(now);
  memoryBuckets.set(key, timestamps);
  return { allowed: true, remaining: maxRequests - timestamps.length };
}

export async function checkEnquiryRateLimit(
  ipHash: string,
  maxPerWindow = 5,
  windowMinutes = 15,
): Promise<{ allowed: boolean }> {
  const mem = checkMemoryRateLimit(
    `enq:${ipHash}`,
    maxPerWindow,
    windowMinutes * 60 * 1000,
  );
  if (!mem.allowed) return { allowed: false };

  try {
    const supabase = await createClient();
    const sinceIso = new Date(
      Date.now() - windowMinutes * 60 * 1000,
    ).toISOString();
    const { count, error } = await supabase
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", sinceIso);

    if (!error && typeof count === "number" && count >= maxPerWindow) {
      return { allowed: false };
    }
  } catch {
    // Fallback to memory rate limit result above
  }

  return { allowed: true };
}
