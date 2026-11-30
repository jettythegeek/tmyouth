"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

export async function moderateListingAction(formData: FormData) {
  const ctx = await requirePermission("marketplace.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (
    !id ||
    !["published", "rejected", "suspended", "archived"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/listings", {
        error: "Invalid listing moderation status.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("business_listings")
    .update({ status: nextStatus })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/listings", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `listing.${nextStatus}`,
    entityType: "business_listing",
    entityId: id,
    summary: `Moderated business listing to ${nextStatus}`,
  });

  revalidatePath("/admin/listings");
  revalidatePath("/marketplace");
  redirect(
    buildAdminRedirectUrl("/admin/listings", {
      success: `Listing status updated to ${nextStatus}.`,
    }),
  );
}

export async function handleListingReportAction(formData: FormData) {
  const ctx = await requirePermission("marketplace.moderate", {
    redirectOnDenied: false,
  });

  const reportId = String(formData.get("report_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();
  const resolutionNote = String(formData.get("resolution_note") ?? "").trim();

  if (
    !reportId ||
    !["reviewing", "resolved", "dismissed"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/listings", {
        error: "Invalid report action.",
      }),
    );
  }

  if (
    (nextStatus === "resolved" || nextStatus === "dismissed") &&
    resolutionNote.length < 4
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/listings", {
        error: "Provide a resolution note (min 4 characters).",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("listing_reports")
    .update({
      status: nextStatus,
      handled_by: ctx.user.id,
      resolution_note: resolutionNote || null,
    })
    .eq("id", reportId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/listings", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `listing_report.${nextStatus}`,
    entityType: "listing_report",
    entityId: reportId,
    summary: `Updated marketplace report to ${nextStatus}`,
    metadata: resolutionNote ? { resolution_note: resolutionNote } : {},
  });

  revalidatePath("/admin/listings");
  redirect(
    buildAdminRedirectUrl("/admin/listings", {
      success: `Report marked ${nextStatus}.`,
    }),
  );
}

export async function moderateConversationAction(formData: FormData) {
  const ctx = await requirePermission("marketplace.moderate", {
    redirectOnDenied: false,
  });

  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (!conversationId || !["open", "closed"].includes(nextStatus)) {
    redirect(
      buildAdminRedirectUrl("/admin/listings", {
        error: "Invalid conversation moderation action.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("marketplace_conversations")
    .update({ status: nextStatus })
    .eq("id", conversationId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/listings", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `marketplace_conversation.${nextStatus}`,
    entityType: "marketplace_conversation",
    entityId: conversationId,
    summary: `Moderator set marketplace conversation status to ${nextStatus}`,
  });

  revalidatePath("/admin/listings");
  revalidatePath("/member/messages");
  redirect(
    buildAdminRedirectUrl("/admin/listings", {
      success: `Conversation marked ${nextStatus}.`,
    }),
  );
}
