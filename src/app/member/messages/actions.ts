"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { sendPushToUsers } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { marketplaceReplySchema } from "@/lib/validators";
import type { ActionState } from "@/components/member/actionTypes";

export async function replyMarketplaceConversationAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAuth("/member/messages");

  const parsed = marketplaceReplySchema.safeParse({
    conversation_id: String(formData.get("conversation_id") ?? ""),
    body: String(formData.get("body") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Please enter a reply.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reply_marketplace_conversation", {
    p_conversation_id: parsed.data.conversation_id,
    p_body: parsed.data.body,
  });

  if (error) {
    return {
      status: "error",
      message: error.message || "Unable to send your reply right now.",
    };
  }

  const result = (data ?? {}) as {
    recipient_user_id?: string | null;
    sender_name?: string;
    business_name?: string;
    subject?: string;
  };

  if (result.recipient_user_id) {
    await sendPushToUsers({
      userIds: [result.recipient_user_id],
      category: "messages",
      payload: {
        title: `New Message from ${result.sender_name ?? "TPYA Marketplace"}`,
        body: parsed.data.body.slice(0, 160),
        url: `/member/messages?thread=${parsed.data.conversation_id}`,
        category: "messages",
        tag: `tpya-msg-${parsed.data.conversation_id}`,
        urgent: true,
      },
    });
  }

  revalidatePath("/member/messages");
  revalidatePath("/member", "layout");
  return {
    status: "success",
    message: "Reply sent.",
  };
}

export async function toggleMarketplaceConversationStatusAction(
  formData: FormData,
): Promise<void> {
  const ctx = await requireAuth("/member/messages");
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (!conversationId || !["open", "closed"].includes(nextStatus)) {
    return;
  }

  const supabase = await createClient();
  await supabase
    .from("marketplace_conversations")
    .update({ status: nextStatus })
    .eq("id", conversationId)
    .or(`seller_id.eq.${ctx.user.id},buyer_id.eq.${ctx.user.id}`);

  revalidatePath("/member/messages");
  revalidatePath("/member", "layout");
}
