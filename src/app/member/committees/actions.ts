"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";

export async function requestCommitteeJoinAction(
  committeeId: string,
): Promise<{ ok: boolean; message: string }> {
  const ctx = await requireAuth("/member/committees");
  if (!isFeatureEnabled(ctx.featureFlags, "committees")) {
    return { ok: false, message: "Committees module is currently disabled." };
  }
  if (!ctx.isVerifiedMember && !ctx.permissions.includes("committees.manage")) {
    return {
      ok: false,
      message: "Only verified members can request to join a committee.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("committee_members").insert({
    committee_id: committeeId,
    user_id: ctx.user.id,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: "You already have a membership or pending request for this committee.",
      };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/member/committees");
  return {
    ok: true,
    message: "Committee join request submitted for review.",
  };
}

export async function withdrawCommitteeMembershipAction(
  membershipId: string,
): Promise<{ ok: boolean; message: string }> {
  const ctx = await requireAuth("/member/committees");
  if (!isFeatureEnabled(ctx.featureFlags, "committees")) {
    return { ok: false, message: "Committees module is currently disabled." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("committee_members")
    .delete()
    .eq("id", membershipId)
    .eq("user_id", ctx.user.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/member/committees");
  return {
    ok: true,
    message: "Committee membership / request withdrawn.",
  };
}
