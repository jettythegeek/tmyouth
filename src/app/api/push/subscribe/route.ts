import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getPublicVapidKey, isPushConfigured, PUSH_TOPICS } from "@/lib/push";

const subscribeSchema = z.object({
  endpoint: z
    .string()
    .trim()
    .url("Invalid push endpoint URL.")
    .refine(
      (url) => url.startsWith("https://"),
      "Push endpoint must use HTTPS.",
    ),
  keys: z.object({
    p256dh: z.string().trim().min(10).max(512),
    auth: z.string().trim().min(6).max(512),
  }),
  topics: z.array(z.enum(PUSH_TOPICS)).optional(),
});

const unsubscribeSchema = z.object({
  endpoint: z.string().trim().min(10).max(2048),
});

export async function GET() {
  const publicKey = getPublicVapidKey();
  const configured = isPushConfigured();

  let deviceCount = 0;
  let signedIn = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      signedIn = true;
      const { count } = await supabase
        .from("push_subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_active", true);
      deviceCount = count ?? 0;
    }
  } catch {
    // Public status check still succeeds without user session
  }

  return NextResponse.json({
    configured,
    publicKey,
    signedIn,
    deviceCount,
  });
}

export async function POST(request: NextRequest) {
  if (!isPushConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Push notifications are not configured on the server yet." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid push subscription.",
      },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const userAgent = request.headers.get("user-agent") ?? undefined;

  const { data, error } = await supabase.rpc("upsert_push_subscription", {
    p_endpoint: parsed.data.endpoint,
    p_p256dh: parsed.data.keys.p256dh,
    p_auth: parsed.data.keys.auth,
    p_user_agent: userAgent,
    p_topics: parsed.data.topics,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    subscription: data,
  });
}

export async function DELETE(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const parsed = unsubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Valid push endpoint is required." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_push_subscription", {
    p_endpoint: parsed.data.endpoint,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
