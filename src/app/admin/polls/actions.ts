"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { recordAuditLog } from "@/lib/audit";
import { sendPushBroadcast } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const pollSchema = z.object({
  title: z.string().trim().min(4, "Poll question/title is required.").max(180),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  eligible_scope: z
    .enum(["verified_members", "all_authenticated"])
    .default("verified_members"),
  closes_at: z.string().trim().optional().or(z.literal("")),
  options_raw: z
    .string()
    .trim()
    .min(3, "Provide at least 2 poll options (one per line)."),
});

async function requirePollsManagerAndFlag() {
  const ctx = await requirePermission("polls.manage", {
    redirectOnDenied: false,
  });
  if (!isFeatureEnabled(ctx.featureFlags, "polls")) {
    throw new Error("Polls module is disabled by feature flag.");
  }
  return ctx;
}

export async function createPollAction(formData: FormData) {
  const ctx = await requirePollsManagerAndFlag();
  const parsed = pollSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || "",
    eligible_scope: formData.get("eligible_scope") || "verified_members",
    closes_at: formData.get("closes_at") || "",
    options_raw: formData.get("options_raw"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/polls", {
        error: parsed.error.issues[0]?.message ?? "Invalid poll details.",
      }),
    );
  }

  const options = parsed.data.options_raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (options.length < 2) {
    redirect(
      buildAdminRedirectUrl("/admin/polls", {
        error: "Enter at least 2 poll options (one per line).",
      }),
    );
  }

  const openImmediately = formData.get("open_immediately") === "on";
  const supabase = await createClient();
  const { data: poll, error } = await supabase
    .from("polls")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description || null,
      eligible_scope: parsed.data.eligible_scope,
      status: openImmediately ? "open" : "draft",
      opens_at: openImmediately ? new Date().toISOString() : null,
      closes_at: parsed.data.closes_at
        ? new Date(parsed.data.closes_at).toISOString()
        : null,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !poll) {
    redirect(
      buildAdminRedirectUrl("/admin/polls", {
        error: error?.message ?? "Failed to create poll.",
      }),
    );
  }

  const { error: optError } = await supabase.from("poll_options").insert(
    options.map((label, idx) => ({
      poll_id: poll.id,
      label,
      sort_order: idx + 1,
    })),
  );

  if (optError) {
    redirect(
      buildAdminRedirectUrl("/admin/polls", {
        error: `Poll created, but saving options failed: ${optError.message}`,
      }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "poll.created",
    entityType: "poll",
    entityId: poll.id,
    summary: `Created consultative poll "${parsed.data.title}" (${options.length} options)`,
  });

  if (openImmediately) {
    await sendPushBroadcast({
      category: "system",
      audience: "verified_members",
      payload: {
        title: `New Community Poll: ${parsed.data.title}`,
        body: parsed.data.description?.slice(0, 150) || "Cast your vote now in the TPYA Member Portal.",
        url: "/member/polls",
        category: "system",
        tag: `tpya-poll-${poll.id}`,
      },
    });
  }

  revalidatePath("/admin/polls");
  revalidatePath("/member/polls");
  redirect(
    buildAdminRedirectUrl("/admin/polls", {
      success: "Consultative poll created.",
    }),
  );
}

export async function transitionPollStatusAction(formData: FormData) {
  const ctx = await requirePollsManagerAndFlag();
  const pollId = String(formData.get("poll_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (
    !pollId ||
    !["draft", "open", "closed", "archived"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/polls", {
        error: "Invalid poll status transition.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: poll, error } = await supabase
    .from("polls")
    .update({
      status: nextStatus,
      ...(nextStatus === "open" ? { opens_at: new Date().toISOString() } : {}),
    })
    .eq("id", pollId)
    .select("id, title, description")
    .maybeSingle();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/polls", { error: error.message }));
  }

  if (nextStatus === "open" && poll) {
    await sendPushBroadcast({
      category: "system",
      audience: "verified_members",
      payload: {
        title: `Community Poll Now Open: ${poll.title}`,
        body: poll.description?.slice(0, 150) || "Share your voice in the TPYA Member Portal.",
        url: "/member/polls",
        category: "system",
        tag: `tpya-poll-${poll.id}`,
      },
    });
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `poll.${nextStatus}`,
    entityType: "poll",
    entityId: pollId,
    summary: `Updated poll status to ${nextStatus}`,
  });

  revalidatePath("/admin/polls");
  revalidatePath("/member/polls");
  redirect(
    buildAdminRedirectUrl("/admin/polls", {
      success: `Poll marked ${nextStatus}.`,
    }),
  );
}
