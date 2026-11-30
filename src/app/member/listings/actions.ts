"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { businessListingSchema } from "@/lib/validators";
import type { ActionState } from "@/components/member/actionTypes";

export async function saveBusinessListingAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/listings");
  const supabase = await createClient();

  const listingId = String(formData.get("listing_id") ?? "").trim();
  const intent = String(formData.get("intent") ?? "pending_review").trim();
  const nextStatus =
    intent === "draft"
      ? "draft"
      : intent === "archived"
        ? "archived"
        : "pending_review";

  const priceOnRequest = formData.get("price_on_request") === "on";
  const rawPrice = String(formData.get("price_ngn") ?? "").trim();

  const parsed = businessListingSchema.safeParse({
    business_id: formData.get("business_id") ?? "",
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    price_ngn: priceOnRequest || rawPrice === "" ? null : Number(rawPrice),
    price_on_request: priceOnRequest,
    availability: formData.get("availability") ?? "available",
    category: formData.get("category") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted listing fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  // Verify business ownership and non-suspended status
  const { data: biz } = await supabase
    .from("businesses")
    .select("id, status, owner_id")
    .eq("id", data.business_id)
    .eq("owner_id", ctx.user.id)
    .maybeSingle();

  if (!biz) {
    return {
      status: "error",
      message: "Selected business was not found in your account.",
    };
  }
  if (biz.status === "suspended") {
    return {
      status: "error",
      message: "Listings cannot be added or updated for a suspended business.",
    };
  }

  if (listingId) {
    const { error } = await supabase
      .from("business_listings")
      .update({
        business_id: data.business_id,
        title: data.title,
        description: data.description || null,
        price_ngn: data.price_on_request ? null : data.price_ngn ?? null,
        price_on_request: data.price_on_request,
        availability: data.availability,
        category: data.category || null,
        status: nextStatus,
      })
      .eq("id", listingId)
      .eq("owner_id", ctx.user.id);

    if (error) {
      return {
        status: "error",
        message: `Unable to update listing: ${error.message}`,
      };
    }

    revalidatePath("/member/listings");
    return {
      status: "success",
      message:
        nextStatus === "pending_review"
          ? "Listing updated and submitted for moderation review."
          : nextStatus === "archived"
            ? "Listing archived."
            : "Listing draft saved.",
    };
  }

  const { error } = await supabase.from("business_listings").insert({
    business_id: data.business_id,
    owner_id: ctx.user.id,
    title: data.title,
    description: data.description || null,
    price_ngn: data.price_on_request ? null : data.price_ngn ?? null,
    price_on_request: data.price_on_request,
    availability: data.availability,
    category: data.category || null,
    status: nextStatus === "archived" ? "draft" : nextStatus,
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to create listing: ${error.message}`,
    };
  }

  revalidatePath("/member/listings");
  return {
    status: "success",
    message:
      nextStatus === "pending_review"
        ? "Listing created and submitted for moderation review."
        : "Listing draft saved.",
  };
}

export async function deleteBusinessListingAction(
  listingId: string,
): Promise<{ ok: boolean; message?: string }> {
  const ctx = await requireAuth("/member/listings");
  const supabase = await createClient();

  const { error } = await supabase
    .from("business_listings")
    .delete()
    .eq("id", listingId)
    .eq("owner_id", ctx.user.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/member/listings");
  return { ok: true };
}
