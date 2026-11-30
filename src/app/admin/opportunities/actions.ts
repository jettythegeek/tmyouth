"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";
import { sendPushBroadcast } from "@/lib/push";
import { opportunitySubmissionSchema } from "@/lib/validators";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl, createAdminSlug } from "@/components/admin";

export async function createOfficialOpportunityAction(formData: FormData) {
  const ctx = await requirePermission("opportunities.moderate", {
    redirectOnDenied: false,
  });

  const parsed = opportunitySubmissionSchema.safeParse({
    title: formData.get("title"),
    organisation: formData.get("organisation"),
    category: formData.get("category"),
    description: formData.get("description"),
    eligibility: formData.get("eligibility") || "",
    location: formData.get("location") || "",
    work_mode: formData.get("work_mode") || "onsite",
    deadline: formData.get("deadline") || "",
    application_url: formData.get("application_url") || "",
    source_name: formData.get("source_name"),
    source_url: formData.get("source_url") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", {
        error: parsed.error.issues[0]?.message ?? "Invalid opportunity fields.",
      }),
    );
  }

  const supabase = await createClient();
  const slug = createAdminSlug(parsed.data.title);
  const { data, error } = await supabase
    .from("opportunities")
    .insert({
      slug,
      title: parsed.data.title,
      organisation: parsed.data.organisation,
      category: parsed.data.category,
      description: parsed.data.description,
      eligibility: parsed.data.eligibility || null,
      location: parsed.data.location || null,
      work_mode: parsed.data.work_mode,
      deadline: parsed.data.deadline
        ? new Date(parsed.data.deadline).toISOString()
        : null,
      application_url: parsed.data.application_url || null,
      source_name: parsed.data.source_name,
      source_url: parsed.data.source_url || null,
      status: "published",
      is_featured: formData.get("is_featured") === "on",
      is_demo: false,
      submitted_by: ctx.user.id,
      reviewed_by: ctx.user.id,
      published_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", { error: error.message }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "opportunity.official_published",
    entityType: "opportunity",
    entityId: data?.id ?? null,
    summary: `Published official opportunity "${parsed.data.title}"`,
  });

  await sendPushBroadcast({
    category: "opportunities",
    audience: "public",
    payload: {
      title: `New Opportunity: ${parsed.data.title}`,
      body: `${parsed.data.organisation} — ${parsed.data.description.slice(0, 150)}`,
      url: `/opportunities/${slug}`,
      category: "opportunities",
      tag: `tpya-opp-${data?.id ?? slug}`,
    },
  });

  revalidatePath("/admin/opportunities");
  revalidatePath("/opportunities");
  revalidatePath("/member/opportunities");
  redirect(
    buildAdminRedirectUrl("/admin/opportunities", {
      status: "published",
      success: "Official opportunity published.",
    }),
  );
}

export async function updateOpportunityAction(formData: FormData) {
  const ctx = await requirePermission("opportunities.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  const parsed = opportunitySubmissionSchema.safeParse({
    title: formData.get("title"),
    organisation: formData.get("organisation"),
    category: formData.get("category"),
    description: formData.get("description"),
    eligibility: formData.get("eligibility") || "",
    location: formData.get("location") || "",
    work_mode: formData.get("work_mode") || "onsite",
    deadline: formData.get("deadline") || "",
    application_url: formData.get("application_url") || "",
    source_name: formData.get("source_name"),
    source_url: formData.get("source_url") || "",
  });

  if (!id || !parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", {
        error: parsed.success
          ? "Missing opportunity ID."
          : parsed.error.issues[0]?.message ?? "Invalid opportunity update.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("opportunities")
    .update({
      title: parsed.data.title,
      organisation: parsed.data.organisation,
      category: parsed.data.category,
      description: parsed.data.description,
      eligibility: parsed.data.eligibility || null,
      location: parsed.data.location || null,
      work_mode: parsed.data.work_mode,
      deadline: parsed.data.deadline
        ? new Date(parsed.data.deadline).toISOString()
        : null,
      application_url: parsed.data.application_url || null,
      source_name: parsed.data.source_name,
      source_url: parsed.data.source_url || null,
    })
    .eq("id", id);

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", { error: error.message }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "opportunity.updated",
    entityType: "opportunity",
    entityId: id,
    summary: `Updated opportunity "${parsed.data.title}"`,
  });

  revalidatePath("/admin/opportunities");
  revalidatePath("/opportunities");
  revalidatePath("/member/opportunities");
  redirect(
    buildAdminRedirectUrl("/admin/opportunities", {
      success: "Opportunity updated.",
    }),
  );
}

export async function deleteOpportunityAction(formData: FormData) {
  const ctx = await requirePermission("opportunities.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", {
        error: "Missing opportunity ID.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("opportunities").delete().eq("id", id);
  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", { error: error.message }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "opportunity.deleted",
    entityType: "opportunity",
    entityId: id,
    summary: "Deleted opportunity",
  });

  revalidatePath("/admin/opportunities");
  revalidatePath("/opportunities");
  revalidatePath("/member/opportunities");
  redirect(
    buildAdminRedirectUrl("/admin/opportunities", {
      success: "Opportunity deleted.",
    }),
  );
}

export async function moderateOpportunityAction(formData: FormData) {
  const ctx = await requirePermission("opportunities.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();
  const rejectionReason = String(formData.get("rejection_reason") ?? "").trim();

  if (
    !id ||
    !["published", "rejected", "closed", "archived"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", {
        error: "Invalid moderation action.",
      }),
    );
  }

  if (nextStatus === "rejected" && rejectionReason.length < 4) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", {
        error: "Rejection reason is required (min 4 characters).",
      }),
    );
  }

  const supabase = await createClient();
  const { data: opp } = await supabase
    .from("opportunities")
    .select("id, slug, title, organisation, description, submitted_by")
    .eq("id", id)
    .maybeSingle();

  if (!opp) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", {
        error: "Opportunity not found.",
      }),
    );
  }

  const { error } = await supabase
    .from("opportunities")
    .update({
      status: nextStatus,
      reviewed_by: ctx.user.id,
      rejection_reason: nextStatus === "rejected" ? rejectionReason : null,
      ...(nextStatus === "published"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", id);

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", { error: error.message }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `opportunity.${nextStatus}`,
    entityType: "opportunity",
    entityId: id,
    summary: `Marked opportunity "${opp.title}" as ${nextStatus}`,
    metadata: rejectionReason ? { rejection_reason: rejectionReason } : {},
  });

  if (opp.submitted_by && (nextStatus === "published" || nextStatus === "rejected")) {
    await createNotification({
      userId: opp.submitted_by,
      title:
        nextStatus === "published"
          ? "Opportunity Published"
          : "Opportunity Submission Update",
      body:
        nextStatus === "published"
          ? `Your submitted opportunity "${opp.title}" has been approved and published.`
          : `Your submitted opportunity "${opp.title}" was not published: ${rejectionReason}`,
      category: "opportunities",
      linkUrl: nextStatus === "published" ? `/opportunities/${opp.slug}` : "/opportunities",
    });
  }

  if (nextStatus === "published") {
    await sendPushBroadcast({
      category: "opportunities",
      audience: "public",
      payload: {
        title: `New Opportunity: ${opp.title}`,
        body: `${opp.organisation} — ${opp.description.slice(0, 150)}`,
        url: `/opportunities/${opp.slug}`,
        category: "opportunities",
        tag: `tpya-opp-${opp.id}`,
      },
    });
  }

  revalidatePath("/admin/opportunities");
  revalidatePath("/opportunities");
  revalidatePath("/member/opportunities");
  redirect(
    buildAdminRedirectUrl("/admin/opportunities", {
      success: `Opportunity updated to ${nextStatus}.`,
    }),
  );
}

export async function toggleFeatureOpportunityAction(formData: FormData) {
  const ctx = await requirePermission("opportunities.moderate", {
    redirectOnDenied: false,
  });

  const id = String(formData.get("id") ?? "").trim();
  const nextFeatured = formData.get("next_featured") === "true";

  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", { error: "Missing ID." }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("opportunities")
    .update({ is_featured: nextFeatured })
    .eq("id", id);

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/opportunities", { error: error.message }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: nextFeatured ? "opportunity.featured" : "opportunity.unfeatured",
    entityType: "opportunity",
    entityId: id,
    summary: `${nextFeatured ? "Featured" : "Unfeatured"} opportunity`,
  });

  revalidatePath("/admin/opportunities");
  revalidatePath("/opportunities");
  redirect(
    buildAdminRedirectUrl("/admin/opportunities", {
      success: nextFeatured
        ? "Opportunity marked as featured."
        : "Removed featured status.",
    }),
  );
}
