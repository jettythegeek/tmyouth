"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl, createAdminSlug } from "@/components/admin";

const projectSchema = z.object({
  title: z.string().trim().min(3, "Project title is required.").max(160),
  objectives: z.string().trim().max(2000).optional().or(z.literal("")),
  committee_id: z.string().uuid().optional().or(z.literal("")),
  start_date: z.string().trim().optional().or(z.literal("")),
  end_date: z.string().trim().optional().or(z.literal("")),
  approved_budget_ngn: z.coerce.number().nonnegative().nullable().optional(),
  progress_percent: z.coerce.number().int().min(0).max(100).default(0),
  status: z
    .enum(["planned", "active", "on_hold", "completed", "cancelled"])
    .default("planned"),
  is_public_summary: z.boolean().default(true),
});

async function requireProjectsManagerAndFlag() {
  const ctx = await requirePermission("projects.manage", {
    redirectOnDenied: false,
  });
  if (!isFeatureEnabled(ctx.featureFlags, "projects")) {
    throw new Error("Projects module is disabled by feature flag.");
  }
  return ctx;
}

export async function createProjectAction(formData: FormData) {
  const ctx = await requireProjectsManagerAndFlag();
  const rawBudget = String(formData.get("approved_budget_ngn") ?? "").trim();
  const parsed = projectSchema.safeParse({
    title: formData.get("title"),
    objectives: formData.get("objectives") || "",
    committee_id: formData.get("committee_id") || "",
    start_date: formData.get("start_date") || "",
    end_date: formData.get("end_date") || "",
    approved_budget_ngn: rawBudget ? Number(rawBudget) : null,
    progress_percent: formData.get("progress_percent") || 0,
    status: formData.get("status") || "planned",
    is_public_summary: formData.get("is_public_summary") === "on",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/projects", {
        error: parsed.error.issues[0]?.message ?? "Invalid project fields.",
      }),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .insert({
      slug: createAdminSlug(parsed.data.title),
      title: parsed.data.title,
      objectives: parsed.data.objectives || null,
      committee_id: parsed.data.committee_id || null,
      owner_id: ctx.user.id,
      start_date: parsed.data.start_date || null,
      end_date: parsed.data.end_date || null,
      approved_budget_ngn: parsed.data.approved_budget_ngn ?? null,
      progress_percent: parsed.data.progress_percent,
      status: parsed.data.status,
      is_public_summary: parsed.data.is_public_summary,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/projects", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "project.created",
    entityType: "project",
    entityId: data?.id ?? null,
    summary: `Created project "${parsed.data.title}"`,
  });

  revalidatePath("/admin/projects");
  redirect(
    buildAdminRedirectUrl("/admin/projects", {
      success: `Project "${parsed.data.title}" created.`,
    }),
  );
}

export async function updateProjectProgressAction(formData: FormData) {
  const ctx = await requireProjectsManagerAndFlag();
  const projectId = String(formData.get("project_id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const progress = Number(formData.get("progress_percent") ?? 0);

  if (
    !projectId ||
    !["planned", "active", "on_hold", "completed", "cancelled"].includes(status) ||
    !Number.isFinite(progress) ||
    progress < 0 ||
    progress > 100
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/projects", {
        error: "Invalid project progress update.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({ status, progress_percent: Math.round(progress) })
    .eq("id", projectId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/projects", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "project.progress_updated",
    entityType: "project",
    entityId: projectId,
    summary: `Updated project status to ${status} (${Math.round(progress)}%)`,
  });

  revalidatePath("/admin/projects");
  redirect(
    buildAdminRedirectUrl("/admin/projects", {
      success: "Project progress updated.",
    }),
  );
}

export async function addProjectMilestoneAction(formData: FormData) {
  const ctx = await requireProjectsManagerAndFlag();
  const projectId = String(formData.get("project_id") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const dueDate = String(formData.get("due_date") ?? "").trim();

  if (!projectId || title.length < 2) {
    redirect(
      buildAdminRedirectUrl("/admin/projects", {
        error: "Milestone title is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("project_milestones").insert({
    project_id: projectId,
    title,
    due_date: dueDate || null,
  });

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/projects", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "project.milestone_added",
    entityType: "project",
    entityId: projectId,
    summary: `Added milestone "${title}"`,
  });

  revalidatePath("/admin/projects");
  redirect(
    buildAdminRedirectUrl("/admin/projects", {
      success: "Milestone added.",
    }),
  );
}

export async function toggleMilestoneCompleteAction(formData: FormData) {
  const ctx = await requireProjectsManagerAndFlag();
  const milestoneId = String(formData.get("milestone_id") ?? "").trim();
  const nextCompleted = formData.get("next_completed") === "true";

  if (!milestoneId) {
    redirect(buildAdminRedirectUrl("/admin/projects", { error: "Missing milestone ID." }));
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("project_milestones")
    .update({
      is_completed: nextCompleted,
      completed_at: nextCompleted ? new Date().toISOString() : null,
    })
    .eq("id", milestoneId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/projects", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "project.milestone_toggled",
    entityType: "project_milestone",
    entityId: milestoneId,
    summary: `Marked milestone as ${nextCompleted ? "completed" : "incomplete"}`,
  });

  revalidatePath("/admin/projects");
  redirect(
    buildAdminRedirectUrl("/admin/projects", {
      success: "Milestone updated.",
    }),
  );
}

export async function addProjectUpdateAction(formData: FormData) {
  const ctx = await requireProjectsManagerAndFlag();
  const projectId = String(formData.get("project_id") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();

  if (!projectId || summary.length < 5) {
    redirect(
      buildAdminRedirectUrl("/admin/projects", {
        error: "Progress update summary must be at least 5 characters.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("project_updates").insert({
    project_id: projectId,
    author_id: ctx.user.id,
    summary,
  });

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/projects", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "project.update_posted",
    entityType: "project",
    entityId: projectId,
    summary: "Posted project progress update",
  });

  revalidatePath("/admin/projects");
  redirect(
    buildAdminRedirectUrl("/admin/projects", {
      success: "Project update posted.",
    }),
  );
}
