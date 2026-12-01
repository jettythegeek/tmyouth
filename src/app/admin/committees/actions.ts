"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createNotification, recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl, createAdminSlug } from "@/components/admin";

const committeeSchema = z.object({
  name: z.string().trim().min(2, "Committee name is required.").max(120),
  mandate: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(["active", "inactive", "archived"]).default("active"),
  head_user_id: z.string().uuid().optional().or(z.literal("")),
});

async function requireCommitteesManagerAndFlag() {
  const ctx = await requirePermission("committees.manage", {
    redirectOnDenied: false,
  });
  if (!isFeatureEnabled(ctx.featureFlags, "committees")) {
    throw new Error("Committees module is disabled by feature flag.");
  }
  return ctx;
}

export async function createCommitteeAction(formData: FormData) {
  const ctx = await requireCommitteesManagerAndFlag();
  const parsed = committeeSchema.safeParse({
    name: formData.get("name"),
    mandate: formData.get("mandate") || "",
    status: formData.get("status") || "active",
    head_user_id: formData.get("head_user_id") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/committees", {
        error: parsed.error.issues[0]?.message ?? "Invalid committee fields.",
      }),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("committees")
    .insert({
      slug: createAdminSlug(parsed.data.name),
      name: parsed.data.name,
      mandate: parsed.data.mandate || null,
      status: parsed.data.status,
      head_user_id: parsed.data.head_user_id || null,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/committees", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "committee.created",
    entityType: "committee",
    entityId: data?.id ?? null,
    summary: `Created committee "${parsed.data.name}"`,
  });

  revalidatePath("/admin/committees");
  revalidatePath("/member/committees");
  redirect(
    buildAdminRedirectUrl("/admin/committees", {
      success: `Committee "${parsed.data.name}" created.`,
    }),
  );
}

export async function updateCommitteeAction(formData: FormData) {
  const ctx = await requireCommitteesManagerAndFlag();
  const id = String(formData.get("id") ?? "").trim();
  const parsed = committeeSchema.safeParse({
    name: formData.get("name"),
    mandate: formData.get("mandate") || "",
    status: formData.get("status") || "active",
    head_user_id: formData.get("head_user_id") || "",
  });

  if (!id || !parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/committees", {
        error: parsed.success
          ? "Committee ID is required."
          : parsed.error.issues[0]?.message ?? "Invalid committee update.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("committees")
    .update({
      name: parsed.data.name,
      mandate: parsed.data.mandate || null,
      status: parsed.data.status,
      head_user_id: parsed.data.head_user_id || null,
    })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/committees", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "committee.updated",
    entityType: "committee",
    entityId: id,
    summary: `Updated committee "${parsed.data.name}" (${parsed.data.status})`,
  });

  revalidatePath("/admin/committees");
  revalidatePath("/member/committees");
  redirect(
    buildAdminRedirectUrl("/admin/committees", {
      success: `Committee "${parsed.data.name}" updated.`,
    }),
  );
}

export async function deleteCommitteeAction(formData: FormData) {
  const ctx = await requireCommitteesManagerAndFlag();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/committees", {
        error: "Committee ID is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("committees").delete().eq("id", id);
  if (error) {
    redirect(buildAdminRedirectUrl("/admin/committees", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "committee.deleted",
    entityType: "committee",
    entityId: id,
    summary: "Deleted committee",
  });

  revalidatePath("/admin/committees");
  revalidatePath("/member/committees");
  redirect(
    buildAdminRedirectUrl("/admin/committees", {
      success: "Committee deleted.",
    }),
  );
}

export async function decideCommitteeMemberAction(formData: FormData) {
  const ctx = await requireCommitteesManagerAndFlag();
  const membershipId = String(formData.get("membership_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (
    !membershipId ||
    !["approved", "rejected", "removed"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/committees", {
        error: "Invalid committee member decision.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("committee_members")
    .select("id, user_id, committee_id")
    .eq("id", membershipId)
    .maybeSingle();

  const { error } = await supabase
    .from("committee_members")
    .update({
      status: nextStatus,
      decided_at: new Date().toISOString(),
      decided_by: ctx.user.id,
    })
    .eq("id", membershipId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/committees", { error: error.message }));
  }

  if (row?.user_id) {
    const { data: comm } = await supabase
      .from("committees")
      .select("name")
      .eq("id", row.committee_id)
      .maybeSingle();

    await createNotification({
      userId: row.user_id,
      title: `Committee Update: ${comm?.name ?? "TPYA Committee"}`,
      body:
        nextStatus === "approved"
          ? `Your request to join ${comm?.name ?? "the committee"} has been approved.`
          : nextStatus === "removed"
            ? `Your membership in ${comm?.name ?? "the committee"} has been ended.`
            : `Your request to join ${comm?.name ?? "the committee"} was not approved.`,
      category: "system",
      linkUrl: "/member/committees",
    });
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `committee_member.${nextStatus}`,
    entityType: "committee_member",
    entityId: membershipId,
    summary: `Updated committee membership request to ${nextStatus}`,
  });

  revalidatePath("/admin/committees");
  revalidatePath("/member/committees");
  redirect(
    buildAdminRedirectUrl("/admin/committees", {
      success: `Committee member request ${nextStatus}.`,
    }),
  );
}
