"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

export async function moderateBusinessAction(formData: FormData) {
  const ctx = await requirePermission("marketplace.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();

  if (
    !id ||
    !["published", "rejected", "suspended", "archived"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/businesses", {
        error: "Invalid business moderation action.",
      }),
    );
  }

  if (
    (nextStatus === "suspended" || nextStatus === "rejected") &&
    reason.length < 5
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/businesses", {
        error: `A mandatory reason (min 5 chars) is required to mark a business ${nextStatus}.`,
      }),
    );
  }

  const supabase = await createClient();
  const { data: biz } = await supabase
    .from("businesses")
    .select("id, name, owner_id")
    .eq("id", id)
    .maybeSingle();

  if (!biz) {
    redirect(
      buildAdminRedirectUrl("/admin/businesses", {
        error: "Business not found.",
      }),
    );
  }

  const { error } = await supabase
    .from("businesses")
    .update({
      status: nextStatus,
      reviewed_by: ctx.user.id,
      suspension_reason:
        nextStatus === "suspended" || nextStatus === "rejected" ? reason : null,
      ...(nextStatus === "published"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", id);

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/businesses", { error: error.message }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `business.${nextStatus}`,
    entityType: "business",
    entityId: id,
    summary: `Updated business "${biz.name}" status to ${nextStatus}`,
    metadata: reason ? { reason } : {},
  });

  await createNotification({
    userId: biz.owner_id,
    title:
      nextStatus === "published"
        ? "Business Approved & Published"
        : `Business Status: ${nextStatus}`,
    body:
      nextStatus === "published"
        ? `Your business "${biz.name}" is now published in the TPYA Youth Marketplace.`
        : `Your business "${biz.name}" status changed to ${nextStatus}${reason ? `: ${reason}` : "."}`,
    category: "marketplace",
    linkUrl: "/member/businesses",
  });

  revalidatePath("/admin/businesses");
  revalidatePath("/marketplace");
  redirect(
    buildAdminRedirectUrl("/admin/businesses", {
      success: `Business "${biz.name}" updated to ${nextStatus}.`,
    }),
  );
}

export async function toggleFeatureBusinessAction(formData: FormData) {
  const ctx = await requirePermission("marketplace.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  const nextFeatured = formData.get("next_featured") === "true";

  if (!id) {
    redirect(buildAdminRedirectUrl("/admin/businesses", { error: "Missing ID." }));
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("businesses")
    .update({ is_featured: nextFeatured })
    .eq("id", id);

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/businesses", { error: error.message }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: nextFeatured ? "business.featured" : "business.unfeatured",
    entityType: "business",
    entityId: id,
    summary: `${nextFeatured ? "Featured" : "Unfeatured"} marketplace business`,
  });

  revalidatePath("/admin/businesses");
  revalidatePath("/marketplace");
  redirect(
    buildAdminRedirectUrl("/admin/businesses", {
      success: nextFeatured
        ? "Business featured."
        : "Business unfeatured.",
    }),
  );
}
