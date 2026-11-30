"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

export async function moderateReviewAction(formData: FormData) {
  const ctx = await requirePermission("marketplace.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();
  const moderationNote = String(formData.get("moderation_note") ?? "").trim();

  if (!id || !["published", "rejected"].includes(nextStatus)) {
    redirect(
      buildAdminRedirectUrl("/admin/reviews", {
        error: "Invalid review moderation status.",
      }),
    );
  }

  if (nextStatus === "rejected" && moderationNote.length < 4) {
    redirect(
      buildAdminRedirectUrl("/admin/reviews", {
        error: "Provide a moderation note when rejecting a review.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("business_reviews")
    .update({
      status: nextStatus,
      moderated_by: ctx.user.id,
      moderation_note: moderationNote || null,
    })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/reviews", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `business_review.${nextStatus}`,
    entityType: "business_review",
    entityId: id,
    summary: `Moderated business review to ${nextStatus}`,
    metadata: moderationNote ? { moderation_note: moderationNote } : {},
  });

  revalidatePath("/admin/reviews");
  revalidatePath("/marketplace");
  redirect(
    buildAdminRedirectUrl("/admin/reviews", {
      success: `Review ${nextStatus}.`,
    }),
  );
}

export async function deleteReviewAction(formData: FormData) {
  const ctx = await requirePermission("marketplace.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/reviews", { error: "Missing review ID." }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("business_reviews")
    .delete()
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/reviews", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "business_review.deleted",
    entityType: "business_review",
    entityId: id,
    summary: "Deleted business review",
  });

  revalidatePath("/admin/reviews");
  revalidatePath("/marketplace");
  redirect(
    buildAdminRedirectUrl("/admin/reviews", {
      success: "Review deleted.",
    }),
  );
}
