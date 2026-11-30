"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasAnyPermission, requireAnyOfficer, requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { sendPushBroadcast } from "@/lib/push";
import { slugify } from "@/lib/format";
import {
  constitutionArticleSchema,
  constitutionDraftSchema,
} from "@/lib/validators";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const amendmentSchema = z.object({
  version_id: z.string().uuid("Invalid constitution version."),
  title: z.string().trim().min(3, "Amendment title is required.").max(180),
  summary: z.string().trim().min(10, "Amendment summary is required.").max(4000),
  affected_articles: z.string().trim().max(240).optional().or(z.literal("")),
  adopted_date: z.string().trim().optional().or(z.literal("")),
});

async function requireConstitutionEditor() {
  const ctx = await requireAnyOfficer();
  if (!hasAnyPermission(ctx.permissions, ["constitution.edit", "constitution.approve"])) {
    throw new Error("Forbidden: missing constitution.edit or constitution.approve permission");
  }
  return ctx;
}

export async function createConstitutionDraftAction(formData: FormData) {
  const ctx = await requireConstitutionEditor();
  const parsed = constitutionDraftSchema.safeParse({
    version_label: formData.get("version_label"),
    title: formData.get("title"),
    preamble: formData.get("preamble") || "",
    effective_date: formData.get("effective_date") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: parsed.error.issues[0]?.message ?? "Invalid draft constitution fields.",
      }),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("constitution_versions")
    .insert({
      version_label: parsed.data.version_label,
      title: parsed.data.title,
      preamble: parsed.data.preamble || null,
      effective_date: parsed.data.effective_date || null,
      status: "draft",
      is_immutable: false,
      is_demo: false,
      author_id: ctx.user.id,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/constitution", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "constitution.draft_created",
    entityType: "constitution_version",
    entityId: data?.id ?? null,
    summary: `Created constitution draft ${parsed.data.version_label}: ${parsed.data.title}`,
  });

  revalidatePath("/admin/constitution");
  redirect(
    buildAdminRedirectUrl("/admin/constitution", {
      success: `Draft "${parsed.data.version_label}" created.`,
    }),
  );
}

export async function addConstitutionArticleAction(formData: FormData) {
  const ctx = await requireConstitutionEditor();
  const parsed = constitutionArticleSchema.safeParse({
    version_id: formData.get("version_id"),
    article_number: formData.get("article_number"),
    title: formData.get("title"),
    body: formData.get("body"),
    sort_order: formData.get("sort_order") || 0,
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: parsed.error.issues[0]?.message ?? "Invalid article fields.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: version } = await supabase
    .from("constitution_versions")
    .select("id, is_immutable")
    .eq("id", parsed.data.version_id)
    .maybeSingle();

  if (!version) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Constitution version not found.",
      }),
    );
  }
  if (version.is_immutable) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Cannot add articles to a published immutable constitution version.",
      }),
    );
  }

  const articleSlug =
    slugify(`${parsed.data.article_number}-${parsed.data.title}`) || "article";

  const { data, error } = await supabase
    .from("constitution_articles")
    .insert({
      version_id: parsed.data.version_id,
      article_number: parsed.data.article_number,
      slug: articleSlug,
      title: parsed.data.title,
      body: parsed.data.body,
      sort_order: parsed.data.sort_order,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/constitution", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "constitution.article_added",
    entityType: "constitution_article",
    entityId: data?.id ?? null,
    summary: `Added ${parsed.data.article_number}: ${parsed.data.title}`,
  });

  revalidatePath("/admin/constitution");
  redirect(
    buildAdminRedirectUrl("/admin/constitution", {
      success: `Added ${parsed.data.article_number}.`,
    }),
  );
}

export async function deleteConstitutionArticleAction(formData: FormData) {
  const ctx = await requireConstitutionEditor();
  const articleId = String(formData.get("article_id") ?? "").trim();
  const versionId = String(formData.get("version_id") ?? "").trim();

  if (!articleId || !versionId) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Article and version IDs are required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: version } = await supabase
    .from("constitution_versions")
    .select("id, is_immutable")
    .eq("id", versionId)
    .maybeSingle();

  if (!version || version.is_immutable) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Cannot delete articles from an immutable constitution version.",
      }),
    );
  }

  const { error } = await supabase
    .from("constitution_articles")
    .delete()
    .eq("id", articleId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/constitution", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "constitution.article_deleted",
    entityType: "constitution_article",
    entityId: articleId,
    summary: "Deleted article from draft constitution version",
  });

  revalidatePath("/admin/constitution");
  redirect(
    buildAdminRedirectUrl("/admin/constitution", {
      success: "Article deleted from draft.",
    }),
  );
}

export async function addConstitutionAmendmentAction(formData: FormData) {
  const ctx = await requireConstitutionEditor();
  const parsed = amendmentSchema.safeParse({
    version_id: formData.get("version_id"),
    title: formData.get("title"),
    summary: formData.get("summary"),
    affected_articles: formData.get("affected_articles") || "",
    adopted_date: formData.get("adopted_date") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: parsed.error.issues[0]?.message ?? "Invalid amendment details.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: version } = await supabase
    .from("constitution_versions")
    .select("id, is_immutable")
    .eq("id", parsed.data.version_id)
    .maybeSingle();

  if (!version || version.is_immutable) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Cannot attach amendment records to an immutable version.",
      }),
    );
  }

  const { data, error } = await supabase
    .from("constitution_amendments")
    .insert({
      version_id: parsed.data.version_id,
      title: parsed.data.title,
      summary: parsed.data.summary,
      affected_articles: parsed.data.affected_articles || null,
      adopted_date: parsed.data.adopted_date || null,
      approved_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/constitution", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "constitution.amendment_added",
    entityType: "constitution_amendment",
    entityId: data?.id ?? null,
    summary: `Recorded constitution amendment: ${parsed.data.title}`,
  });

  revalidatePath("/admin/constitution");
  redirect(
    buildAdminRedirectUrl("/admin/constitution", {
      success: "Amendment record added to draft.",
    }),
  );
}

export async function publishConstitutionVersionAction(formData: FormData) {
  await requirePermission("constitution.approve", { redirectOnDenied: false });
  const versionId = String(formData.get("version_id") ?? "").trim();

  if (!versionId) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Version ID is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: ver } = await supabase
    .from("constitution_versions")
    .select("version_label, title")
    .eq("id", versionId)
    .maybeSingle();

  const { error } = await supabase.rpc("publish_constitution_version", {
    p_version_id: versionId,
  });

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/constitution", { error: error.message }));
  }

  await sendPushBroadcast({
    category: "announcements",
    audience: "public",
    payload: {
      title: `TPYA Constitution Published (${ver?.version_label ?? "Adopted"})`,
      body: ver?.title
        ? `${ver.title} is now officially published and available to read.`
        : "An updated TPYA Constitution version has been officially published.",
      url: "/constitution",
      category: "announcements",
      tag: `tpya-constitution-${versionId}`,
    },
  });

  revalidatePath("/admin/constitution");
  revalidatePath("/constitution");
  redirect(
    buildAdminRedirectUrl("/admin/constitution", {
      success: "Constitution version published and locked as immutable.",
    }),
  );
}

export async function updateConstitutionDraftAction(formData: FormData) {
  const ctx = await requireConstitutionEditor();
  const versionId = String(formData.get("version_id") ?? "").trim();
  const parsed = constitutionDraftSchema.safeParse({
    version_label: formData.get("version_label"),
    title: formData.get("title"),
    preamble: formData.get("preamble") || "",
    effective_date: formData.get("effective_date") || "",
  });

  if (!versionId || !parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: parsed.success
          ? "Version ID is required."
          : parsed.error.issues[0]?.message ?? "Invalid draft update.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: ver } = await supabase
    .from("constitution_versions")
    .select("id, is_immutable")
    .eq("id", versionId)
    .maybeSingle();

  if (!ver || ver.is_immutable) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Published immutable constitution versions cannot be edited.",
      }),
    );
  }

  const { error } = await supabase
    .from("constitution_versions")
    .update({
      version_label: parsed.data.version_label,
      title: parsed.data.title,
      preamble: parsed.data.preamble || null,
      effective_date: parsed.data.effective_date || null,
    })
    .eq("id", versionId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/constitution", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "constitution.draft_updated",
    entityType: "constitution_version",
    entityId: versionId,
    summary: `Updated draft constitution ${parsed.data.version_label}`,
  });

  revalidatePath("/admin/constitution");
  redirect(
    buildAdminRedirectUrl("/admin/constitution", {
      success: "Draft constitution updated.",
    }),
  );
}

export async function deleteConstitutionDraftAction(formData: FormData) {
  const ctx = await requireConstitutionEditor();
  const versionId = String(formData.get("version_id") ?? "").trim();

  if (!versionId) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Version ID is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: ver } = await supabase
    .from("constitution_versions")
    .select("id, version_label, is_immutable")
    .eq("id", versionId)
    .maybeSingle();

  if (!ver || ver.is_immutable) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Published immutable constitution versions cannot be deleted.",
      }),
    );
  }

  const { error } = await supabase
    .from("constitution_versions")
    .delete()
    .eq("id", versionId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/constitution", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "constitution.draft_deleted",
    entityType: "constitution_version",
    entityId: versionId,
    summary: `Deleted draft constitution ${ver.version_label}`,
  });

  revalidatePath("/admin/constitution");
  redirect(
    buildAdminRedirectUrl("/admin/constitution", {
      success: `Draft "${ver.version_label}" deleted.`,
    }),
  );
}

export async function archiveConstitutionVersionAction(formData: FormData) {
  const ctx = await requirePermission("constitution.approve", {
    redirectOnDenied: false,
  });
  const versionId = String(formData.get("version_id") ?? "").trim();

  if (!versionId) {
    redirect(
      buildAdminRedirectUrl("/admin/constitution", {
        error: "Version ID is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("constitution_versions")
    .update({ status: "archived" })
    .eq("id", versionId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/constitution", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "constitution.version_archived",
    entityType: "constitution_version",
    entityId: versionId,
    summary: "Archived constitution version",
  });

  revalidatePath("/admin/constitution");
  revalidatePath("/constitution");
  redirect(
    buildAdminRedirectUrl("/admin/constitution", {
      success: "Constitution version archived.",
    }),
  );
}
