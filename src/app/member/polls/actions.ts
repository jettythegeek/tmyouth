"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/components/member/actionTypes";

const voteSchema = z.object({
  poll_id: z.string().uuid(),
  option_id: z.string().uuid("Please select an option before voting."),
});

export async function castPollVoteAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/polls");
  if (!isFeatureEnabled(ctx.featureFlags, "polls")) {
    return { status: "error", message: "Community Polls module is disabled." };
  }

  const parsed = voteSchema.safeParse({
    poll_id: formData.get("poll_id") ?? "",
    option_id: formData.get("option_id") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please select an option before submitting your vote.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("poll_votes").insert({
    poll_id: parsed.data.poll_id,
    option_id: parsed.data.option_id,
    user_id: ctx.user.id,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        status: "error",
        message: "You have already cast your vote in this consultative poll.",
      };
    }
    return {
      status: "error",
      message: `Unable to record vote: ${error.message}`,
    };
  }

  revalidatePath("/member/polls");
  return {
    status: "success",
    message: "Your consultative vote has been recorded!",
  };
}
