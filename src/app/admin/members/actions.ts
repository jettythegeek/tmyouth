"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasAnyPermission, requireAnyOfficer, requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { sendPushToUsers } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const statusUpdateSchema = z.object({
  user_id: z.string().uuid("Invalid member ID."),
  new_status: z.enum(["verified", "suspended", "inactive"]),
  reason: z
    .string()
    .trim()
    .min(
      5,
      "A reason of at least 5 characters is mandatory for member status changes.",
    )
    .max(500),
});

const reissueCardSchema = z.object({
  user_id: z.string().uuid("Invalid member ID."),
  reason: z
    .string()
    .trim()
    .min(4, "Provide a brief reason for reissuing the QR card.")
    .max(300),
});

const directoryProfileSchema = z.object({
  user_id: z.string().uuid("Invalid member ID."),
  directory_opt_in: z.boolean(),
  occupation: z.string().trim().max(120).optional().or(z.literal("")),
  industry: z.string().trim().max(120).optional().or(z.literal("")),
});

function resolveMembersReturnPath(formData: FormData, userId?: string): string {
  const raw = String(formData.get("return_to") ?? "").trim();
  if (raw.startsWith("/admin/members")) return raw;
  return userId && raw === "detail" ? `/admin/members/${userId}` : "/admin/members";
}

export async function updateMemberStatusAction(formData: FormData) {
  await requirePermission("members.manage_status", { redirectOnDenied: false });

  const rawUserId = String(formData.get("user_id") ?? "").trim();
  const returnPath = resolveMembersReturnPath(formData, rawUserId);

  const parsed = statusUpdateSchema.safeParse({
    user_id: rawUserId,
    new_status: formData.get("new_status"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl(returnPath, {
        error: parsed.error.issues[0]?.message ?? "Invalid status update.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_member_status", {
    p_user_id: parsed.data.user_id,
    p_new_status: parsed.data.new_status,
    p_reason: parsed.data.reason,
  });

  if (error) {
    redirect(
      buildAdminRedirectUrl(returnPath, {
        error: error.message,
      }),
    );
  }

  await sendPushToUsers({
    userIds: [parsed.data.user_id],
    category: "membership",
    payload: {
      title: "TPYA Membership Status Updated",
      body: `Your membership status is now ${parsed.data.new_status}: ${parsed.data.reason.slice(0, 150)}`,
      url: "/member/dashboard",
      category: "membership",
    },
  });

  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${parsed.data.user_id}`);
  revalidatePath("/admin/overview");
  revalidatePath("/directory");
  redirect(
    buildAdminRedirectUrl(returnPath, {
      success: `Member status updated to ${parsed.data.new_status}.`,
    }),
  );
}

export async function reissueMemberCardAction(formData: FormData) {
  await requirePermission("members.manage_status", { redirectOnDenied: false });
  const rawUserId = String(formData.get("user_id") ?? "").trim();
  const returnPath = resolveMembersReturnPath(formData, rawUserId);

  const parsed = reissueCardSchema.safeParse({
    user_id: rawUserId,
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl(returnPath, {
        error: parsed.error.issues[0]?.message ?? "Invalid card reissue request.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("reissue_membership_card", {
    p_user_id: parsed.data.user_id,
    p_reason: parsed.data.reason,
  });

  if (error) {
    redirect(buildAdminRedirectUrl(returnPath, { error: error.message }));
  }

  await sendPushToUsers({
    userIds: [parsed.data.user_id],
    category: "membership",
    payload: {
      title: "Digital Membership Card Reissued",
      body: "A new QR code has been issued for your TPYA Digital Membership Card. Open Membership & Card to view it.",
      url: "/member/membership",
      category: "membership",
    },
  });

  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${parsed.data.user_id}`);
  revalidatePath("/member/membership");
  redirect(
    buildAdminRedirectUrl(returnPath, {
      success: "Previous QR card revoked and a fresh Digital Membership Card was issued.",
    }),
  );
}

export async function updateMemberDirectoryAction(formData: FormData) {
  const ctx = await requireAnyOfficer();
  if (
    !hasAnyPermission(ctx.permissions, [
      "members.manage_status",
      "directory.manage",
    ])
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/members", {
        error: "Forbidden: missing members.manage_status or directory.manage permission.",
      }),
    );
  }

  const rawUserId = String(formData.get("user_id") ?? "").trim();
  const returnPath = resolveMembersReturnPath(formData, rawUserId);

  const parsed = directoryProfileSchema.safeParse({
    user_id: rawUserId,
    directory_opt_in: formData.get("directory_opt_in") === "on",
    occupation: formData.get("occupation") || "",
    industry: formData.get("industry") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl(returnPath, {
        error: parsed.error.issues[0]?.message ?? "Invalid directory update.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("member_profiles")
    .update({
      directory_opt_in: parsed.data.directory_opt_in,
      occupation: parsed.data.occupation || null,
      industry: parsed.data.industry || null,
    })
    .eq("id", parsed.data.user_id);

  if (error) {
    redirect(buildAdminRedirectUrl(returnPath, { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "member.directory_updated",
    entityType: "member_profile",
    entityId: parsed.data.user_id,
    summary: `Updated member directory settings (directory_opt_in=${parsed.data.directory_opt_in})`,
  });

  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${parsed.data.user_id}`);
  revalidatePath("/member/directory");
  revalidatePath("/directory");
  redirect(
    buildAdminRedirectUrl(returnPath, {
      success: "Member directory & profile details updated.",
    }),
  );
}
