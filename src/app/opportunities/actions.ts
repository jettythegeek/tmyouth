"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const toggleSaveSchema = z.object({
  opportunityId: z.string().uuid("Invalid opportunity identifier."),
  slug: z.string().trim().min(1).max(200),
});

export interface ToggleSaveOpportunityResult {
  ok: boolean;
  saved: boolean;
  requiresAuth?: boolean;
  message: string;
}

export async function toggleSaveOpportunityAction(
  opportunityId: string,
  slug: string,
): Promise<ToggleSaveOpportunityResult> {
  const parsed = toggleSaveSchema.safeParse({ opportunityId, slug });
  if (!parsed.success) {
    return {
      ok: false,
      saved: false,
      message: "Invalid opportunity request.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      saved: false,
      requiresAuth: true,
      message: "Please sign in to save opportunities to your member portal.",
    };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("saved_opportunities")
    .select("opportunity_id")
    .eq("user_id", user.id)
    .eq("opportunity_id", parsed.data.opportunityId)
    .maybeSingle();

  if (fetchError) {
    return {
      ok: false,
      saved: false,
      message: "Could not check saved status. Please try again.",
    };
  }

  if (existing) {
    const { error: deleteError } = await supabase
      .from("saved_opportunities")
      .delete()
      .eq("user_id", user.id)
      .eq("opportunity_id", parsed.data.opportunityId);

    if (deleteError) {
      return {
        ok: false,
        saved: true,
        message: "Unable to remove saved opportunity right now.",
      };
    }

    revalidatePath("/opportunities");
    revalidatePath(`/opportunities/${parsed.data.slug}`);
    revalidatePath("/member/saved-opportunities");
    return {
      ok: true,
      saved: false,
      message: "Removed from your saved opportunities.",
    };
  }

  const { error: insertError } = await supabase.from("saved_opportunities").insert({
    user_id: user.id,
    opportunity_id: parsed.data.opportunityId,
  });

  if (insertError) {
    return {
      ok: false,
      saved: false,
      message: "Unable to save this opportunity right now.",
    };
  }

  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${parsed.data.slug}`);
  revalidatePath("/member/saved-opportunities");
  return {
    ok: true,
    saved: true,
    message: "Saved to your member opportunities list.",
  };
}
