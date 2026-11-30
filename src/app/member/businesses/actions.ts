"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/format";
import { businessProfileSchema } from "@/lib/validators";
import type { ActionState } from "@/components/member/actionTypes";

export async function saveBusinessProfileAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/businesses");
  const supabase = await createClient();

  if (
    !ctx.isVerifiedMember &&
    !ctx.permissions.includes("marketplace.moderate")
  ) {
    return {
      status: "error",
      message:
        "Only verified TPYA members can create or submit marketplace business profiles.",
    };
  }

  const businessId = String(formData.get("business_id") ?? "").trim();
  const intent = String(formData.get("intent") ?? "pending_review").trim();
  const nextStatus =
    intent === "draft"
      ? "draft"
      : intent === "archived"
        ? "archived"
        : "pending_review";

  const parsed = businessProfileSchema.safeParse({
    name: formData.get("name") ?? "",
    category: formData.get("category") ?? "",
    description: formData.get("description") ?? "",
    service_area: formData.get("service_area") ?? "",
    opening_hours: formData.get("opening_hours") ?? "",
    public_phone: formData.get("public_phone") ?? "",
    public_whatsapp: formData.get("public_whatsapp") ?? "",
    public_email: formData.get("public_email") ?? "",
    website_url: formData.get("website_url") ?? "",
    contact_consent_given: formData.get("contact_consent_given") === "on",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted business fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;
  const hasPublicContact = Boolean(
    data.public_phone || data.public_whatsapp || data.public_email,
  );

  if (hasPublicContact && !data.contact_consent_given) {
    return {
      status: "error",
      message:
        "Please check the public contact consent box before displaying phone, WhatsApp, or email publicly.",
      fieldErrors: {
        contact_consent_given: [
          "Explicit consent is required to publish phone, WhatsApp, or email in the marketplace.",
        ],
      },
    };
  }

  if (businessId) {
    const { data: existing } = await supabase
      .from("businesses")
      .select("id, status, owner_id")
      .eq("id", businessId)
      .eq("owner_id", ctx.user.id)
      .maybeSingle();

    if (!existing) {
      return { status: "error", message: "Business profile not found." };
    }
    if (existing.status === "suspended") {
      return {
        status: "error",
        message:
          "This business is currently suspended and cannot be edited until reviewed by moderators.",
      };
    }

    const { error } = await supabase
      .from("businesses")
      .update({
        name: data.name,
        category: data.category,
        description: data.description,
        service_area: data.service_area || null,
        opening_hours: data.opening_hours || null,
        public_phone: data.contact_consent_given ? data.public_phone || null : null,
        public_whatsapp: data.contact_consent_given
          ? data.public_whatsapp || null
          : null,
        public_email: data.contact_consent_given ? data.public_email || null : null,
        website_url: data.website_url || null,
        contact_consent_given: data.contact_consent_given,
        status: nextStatus,
      })
      .eq("id", businessId)
      .eq("owner_id", ctx.user.id);

    if (error) {
      return {
        status: "error",
        message: `Unable to update business: ${error.message}`,
      };
    }

    revalidatePath("/member/businesses");
    revalidatePath("/member/listings");
    revalidatePath("/member/dashboard");

    return {
      status: "success",
      message:
        nextStatus === "pending_review"
          ? "Business profile updated and submitted for review."
          : nextStatus === "archived"
            ? "Business profile archived."
            : "Business draft saved.",
    };
  }

  const baseSlug = slugify(data.name) || "business";
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  const { error } = await supabase.from("businesses").insert({
    owner_id: ctx.user.id,
    name: data.name,
    slug,
    category: data.category,
    description: data.description,
    service_area: data.service_area || null,
    opening_hours: data.opening_hours || null,
    public_phone: data.contact_consent_given ? data.public_phone || null : null,
    public_whatsapp: data.contact_consent_given
      ? data.public_whatsapp || null
      : null,
    public_email: data.contact_consent_given ? data.public_email || null : null,
    website_url: data.website_url || null,
    contact_consent_given: data.contact_consent_given,
    status: nextStatus === "archived" ? "draft" : nextStatus,
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to create business: ${error.message}`,
    };
  }

  revalidatePath("/member/businesses");
  revalidatePath("/member/listings");
  revalidatePath("/member/dashboard");

  return {
    status: "success",
    message:
      nextStatus === "pending_review"
        ? "Business created and submitted for marketplace review!"
        : "Business draft created.",
  };
}
