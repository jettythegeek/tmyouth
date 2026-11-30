"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendPushToUsers } from "@/lib/push";
import {
  businessReviewSchema,
  listingReportSchema,
  marketplaceBuyerMessageSchema,
} from "@/lib/validators";

export interface MarketplaceActionState {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
  conversationId?: string;
}

export async function submitBusinessReviewAction(
  _prevState: MarketplaceActionState | null,
  formData: FormData,
): Promise<MarketplaceActionState> {
  const businessId = String(formData.get("business_id") ?? "");
  const slug = String(formData.get("slug") ?? "").trim();
  const rating = formData.get("rating");
  const comment = String(formData.get("comment") ?? "");

  const parsed = businessReviewSchema.safeParse({
    business_id: businessId,
    rating,
    comment,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      message: "Please review the highlighted fields before submitting.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      message: "You must be signed in to submit a business review.",
    };
  }

  const { data: business, error: bizError } = await supabase
    .from("businesses")
    .select("id, owner_id, status")
    .eq("id", parsed.data.business_id)
    .maybeSingle();

  if (bizError || !business || business.status !== "published") {
    return {
      ok: false,
      message: "This business profile is not available for reviews.",
    };
  }

  if (business.owner_id === user.id) {
    return {
      ok: false,
      message: "Business owners cannot submit reviews on their own listing.",
    };
  }

  const { error: insertError } = await supabase.from("business_reviews").insert({
    business_id: parsed.data.business_id,
    reviewer_id: user.id,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
    status: "pending_review",
  });

  if (insertError) {
    return {
      ok: false,
      message: "Could not submit your review right now. Please try again.",
    };
  }

  if (slug) {
    revalidatePath(`/marketplace/${slug}`);
  }

  return {
    ok: true,
    message:
      "Thank you! Your review has been submitted and is pending moderation before appearing publicly.",
  };
}

export async function submitListingReportAction(
  _prevState: MarketplaceActionState | null,
  formData: FormData,
): Promise<MarketplaceActionState> {
  const businessId = String(formData.get("business_id") ?? "");
  const rawListingId = String(formData.get("listing_id") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const reason = String(formData.get("reason") ?? "");
  const details = String(formData.get("details") ?? "");

  const parsed = listingReportSchema.safeParse({
    business_id: businessId,
    listing_id: rawListingId ? rawListingId : null,
    reason,
    details,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      message: "Please select a reason and check your report details.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error: insertError } = await supabase.from("listing_reports").insert({
    business_id: parsed.data.business_id,
    listing_id: parsed.data.listing_id ?? null,
    reporter_id: user?.id ?? null,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
    status: "open",
  });

  if (insertError) {
    return {
      ok: false,
      message: "Unable to submit your report right now. Please try again later.",
    };
  }

  if (slug) {
    revalidatePath(`/marketplace/${slug}`);
  }

  return {
    ok: true,
    message:
      "Report received. TPYA marketplace moderators will review this listing.",
  };
}

export async function sendMarketplaceBuyerMessageAction(
  _prevState: MarketplaceActionState | null,
  formData: FormData,
): Promise<MarketplaceActionState> {
  const rawListingId = String(formData.get("listing_id") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();

  const parsed = marketplaceBuyerMessageSchema.safeParse({
    business_id: String(formData.get("business_id") ?? ""),
    listing_id: rawListingId ? rawListingId : null,
    buyer_name: String(formData.get("buyer_name") ?? ""),
    buyer_contact: String(formData.get("buyer_contact") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      message: "Please check the highlighted fields before sending.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const fieldErrors: Record<string, string> = {};
    if (!parsed.data.buyer_name || parsed.data.buyer_name.length < 2) {
      fieldErrors.buyer_name = "Enter your name so the seller knows who is messaging.";
    }
    if (!parsed.data.buyer_contact || parsed.data.buyer_contact.length < 5) {
      fieldErrors.buyer_contact =
        "Provide your phone number, WhatsApp, or email so the seller can respond.";
    }
    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        message: "Please provide your name and contact details.",
        fieldErrors,
      };
    }
  }

  const { data, error } = await supabase.rpc("create_marketplace_conversation", {
    p_business_id: parsed.data.business_id,
    p_listing_id: parsed.data.listing_id ?? undefined,
    p_buyer_name: parsed.data.buyer_name || undefined,
    p_buyer_contact: parsed.data.buyer_contact || undefined,
    p_subject: parsed.data.subject || undefined,
    p_message: parsed.data.message,
  });

  if (error) {
    return {
      ok: false,
      message: error.message || "Could not send your message right now.",
    };
  }

  const result = (data ?? {}) as {
    conversation_id?: string;
    seller_id?: string;
    business_name?: string;
    buyer_name?: string;
    subject?: string;
  };

  if (result.seller_id && result.conversation_id) {
    await sendPushToUsers({
      userIds: [result.seller_id],
      category: "messages",
      payload: {
        title: `New Buyer Message · ${result.business_name ?? "Marketplace"}`,
        body: `${result.buyer_name ?? "A buyer"} (${result.subject ?? "Enquiry"}): ${parsed.data.message.slice(0, 140)}`,
        url: `/member/messages?thread=${result.conversation_id}`,
        category: "messages",
        tag: `tpya-msg-${result.conversation_id}`,
        urgent: true,
      },
    });
  }

  if (slug) {
    revalidatePath(`/marketplace/${slug}`);
  }
  revalidatePath("/member/messages");
  revalidatePath("/member", "layout");

  return {
    ok: true,
    conversationId: result.conversation_id,
    message: user
      ? "Message sent! The seller has been notified and you can track replies in Marketplace Messages."
      : "Message sent! The seller has been notified via instant alert and can reach out using your contact details.",
  };
}
