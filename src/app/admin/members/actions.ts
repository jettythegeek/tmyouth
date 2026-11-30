"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { sendPushToUsers } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const statusUpdateSchema = z.object({
  user_id: z.string().uuid("Invalid member ID."),
  new_status: z.enum(["verified", "suspended", "inactive"]),
  reason: z
    .string()
    .trim()
    .min(5, "A reason of at least 5 characters is mandatory for member status changes.")
    .max(500),
});

export async function updateMemberStatusAction(formData: FormData) {
  await requirePermission("members.manage_status", { redirectOnDenied: false });

  const parsed = statusUpdateSchema.safeParse({
    user_id: formData.get("user_id"),
    new_status: formData.get("new_status"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/members", {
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
      buildAdminRedirectUrl("/admin/members", {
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
  revalidatePath("/admin/overview");
  redirect(
    buildAdminRedirectUrl("/admin/members", {
      success: `Member status updated to ${parsed.data.new_status}.`,
    }),
  );
}
