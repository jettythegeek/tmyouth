"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { businessReviewSchema, listingReportSchema } from "@/lib/validators";

export interface MarketplaceActionState {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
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
