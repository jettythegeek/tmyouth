"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { businessListingSchema } from "@/lib/validators";
import type { ActionState } from "@/components/member/actionTypes";

function readUniqueFormValues(formData: FormData, key: string): string[] {
  return Array.from(
    new Set(
      formData
        .getAll(key)
        .map((v) => String(v).trim())
        .filter(Boolean),
    ),
  );
}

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
    listing_type: formData.get("listing_type") ?? "product",
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    category: formData.get("category") ?? "",
    price_ngn: priceOnRequest || rawPrice === "" ? null : Number(rawPrice),
    price_on_request: priceOnRequest,
    pricing_unit: formData.get("pricing_unit") ?? "fixed",
    availability: formData.get("availability") ?? "available",
    images: readUniqueFormValues(formData, "images"),
    payment_methods: readUniqueFormValues(formData, "payment_methods"),
    fulfillment_options: readUniqueFormValues(formData, "fulfillment_options"),
    delivery_note: formData.get("delivery_note") ?? "",
    item_condition: formData.get("item_condition") ?? "",
    duration_estimate: formData.get("duration_estimate") ?? "",
    service_location_mode: formData.get("service_location_mode") ?? "",
    booking_required: formData.get("booking_required") === "on",
    service_schedule: formData.get("service_schedule") ?? "",
    additional_notes: formData.get("additional_notes") ?? "",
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
    .select("id, status, owner_id, slug")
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

  const isService = data.listing_type === "service";

  const payload = {
    business_id: data.business_id,
    listing_type: data.listing_type,
    title: data.title,
    description: data.description,
    category: data.category,
    price_ngn: data.price_on_request ? null : data.price_ngn ?? null,
    price_on_request: data.price_on_request,
    pricing_unit: data.pricing_unit,
    availability: data.availability,
    images: data.images,
    payment_methods: data.payment_methods,
    fulfillment_options: isService ? [] : data.fulfillment_options,
    delivery_note: isService ? null : data.delivery_note || null,
    item_condition: isService ? null : data.item_condition || null,
    duration_estimate: isService ? data.duration_estimate || null : null,
    service_location_mode: isService
      ? data.service_location_mode || null
      : null,
    booking_required: isService ? data.booking_required : false,
    service_schedule: isService ? data.service_schedule || null : null,
    additional_notes: isService ? data.additional_notes || null : null,
  };

  if (listingId) {
    const { error } = await supabase
      .from("business_listings")
      .update({
        ...payload,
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
    revalidatePath("/marketplace");
    revalidatePath(`/marketplace/${biz.slug}`);
    revalidatePath("/directory");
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
    ...payload,
    owner_id: ctx.user.id,
    status: nextStatus === "archived" ? "draft" : nextStatus,
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to create listing: ${error.message}`,
    };
  }

  revalidatePath("/member/listings");
  revalidatePath("/marketplace");
  revalidatePath(`/marketplace/${biz.slug}`);
  revalidatePath("/directory");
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
  revalidatePath("/marketplace");
  revalidatePath("/directory");
  return { ok: true };
}
