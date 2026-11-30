"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl, createAdminSlug } from "@/components/admin";

const committeeSchema = z.object({
  name: z.string().trim().min(2, "Committee name is required.").max(120),
  mandate: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(["active", "inactive", "archived"]).default("active"),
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
  redirect(
    buildAdminRedirectUrl("/admin/committees", {
      success: `Committee "${parsed.data.name}" created.`,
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

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `committee_member.${nextStatus}`,
    entityType: "committee_member",
    entityId: membershipId,
    summary: `Updated committee membership request to ${nextStatus}`,
  });

  revalidatePath("/admin/committees");
  redirect(
    buildAdminRedirectUrl("/admin/committees", {
      success: `Committee member request ${nextStatus}.`,
    }),
  );
}
