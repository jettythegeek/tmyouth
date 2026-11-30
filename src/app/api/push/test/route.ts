import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPushConfigured, sendPushToUsers } from "@/lib/push";

export async function POST() {
  if (!isPushConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Web Push is not configured on the server." },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, error: "Please sign in to send a test push notification." },
      { status: 401 },
    );
  }

  const result = await sendPushToUsers({
    userIds: [user.id],
    category: "system",
    payload: {
      title: "TPYA Push Notifications Active",
      body: "You'll receive instant alerts for new announcements, opportunities, events, and marketplace messages.",
      url: "/member/notifications",
      category: "system",
      tag: "tpya-test-push",
    },
  });

  if (result.sent === 0) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "No active subscribed devices were found for your account. Enable push notifications on this device first.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    sent: result.sent,
  });
}
