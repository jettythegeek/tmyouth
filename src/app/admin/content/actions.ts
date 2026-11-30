"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { slugify } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { buildAdminRedirectUrl, createAdminSlug } from "@/components/admin";

const pageInputSchema = z.object({
  title: z.string().trim().min(2, "Page title is required.").max(160),
  slug: z.string().trim().max(120).optional().or(z.literal("")),
  summary: z.string().trim().max(600).optional().or(z.literal("")),
  body_text: z.string().trim().max(20000).optional().or(z.literal("")),
});

function parseSectionsInput(title: string, rawBody: string): Json {
  const trimmed = rawBody.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed as Json;
    } catch {
      // Fall through to structured paragraph section
    }
  }
  return [{ heading: title, body: trimmed }] as Json;
}

export async function createCmsPageAction(formData: FormData) {
  const ctx = await requirePermission("cms.manage", { redirectOnDenied: false });
  const parsed = pageInputSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug") || "",
    summary: formData.get("summary") || "",
    body_text: formData.get("body_text") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/content", {
        error: parsed.error.issues[0]?.message ?? "Invalid page input.",
      }),
    );
  }

  const slug = parsed.data.slug
    ? slugify(parsed.data.slug)
    : createAdminSlug(parsed.data.title);
  const sections = parseSectionsInput(
    parsed.data.title,
    parsed.data.body_text ?? "",
  );

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pages")
    .insert({
      title: parsed.data.title,
      slug,
      summary: parsed.data.summary || null,
      sections,
      status: "draft",
      is_demo: false,
      author_id: ctx.user.id,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/content", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "cms.page_created",
    entityType: "page",
    entityId: data?.id ?? null,
    summary: `Created CMS page "${parsed.data.title}" (${slug})`,
  });

  revalidatePath("/admin/content");
  redirect(
    buildAdminRedirectUrl("/admin/content", {
      success: `CMS page "${parsed.data.title}" created as draft.`,
    }),
  );
}

export async function updateCmsPageAction(formData: FormData) {
  const ctx = await requirePermission("cms.manage", { redirectOnDenied: false });
  const id = String(formData.get("id") ?? "").trim();
  const parsed = pageInputSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug") || "",
    summary: formData.get("summary") || "",
    body_text: formData.get("body_text") || "",
  });

  if (!id || !parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/content", {
        error: parsed.success
          ? "Page ID is required."
          : parsed.error.issues[0]?.message ?? "Invalid page update.",
      }),
    );
  }

  const sections = parseSectionsInput(
    parsed.data.title,
    parsed.data.body_text ?? "",
  );
  const supabase = await createClient();
  const { error } = await supabase
    .from("pages")
    .update({
      title: parsed.data.title,
      ...(parsed.data.slug ? { slug: slugify(parsed.data.slug) } : {}),
      summary: parsed.data.summary || null,
      sections,
    })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/content", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "cms.page_updated",
    entityType: "page",
    entityId: id,
    summary: `Updated CMS page "${parsed.data.title}"`,
  });

  revalidatePath("/admin/content");
  redirect(
    buildAdminRedirectUrl("/admin/content", {
      success: "CMS page updated.",
    }),
  );
}

export async function transitionCmsPageAction(formData: FormData) {
  const ctx = await requirePermission("cms.manage", { redirectOnDenied: false });
  const id = String(formData.get("id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();
  const rejectionReason = String(formData.get("rejection_reason") ?? "").trim();

  if (
    !id ||
    !["draft", "pending_review", "published", "rejected", "archived"].includes(
      nextStatus,
    )
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/content", {
        error: "Invalid page transition.",
      }),
    );
  }

  if (nextStatus === "rejected" && rejectionReason.length < 4) {
    redirect(
      buildAdminRedirectUrl("/admin/content", {
        error: "Provide a rejection reason (min 4 characters).",
      }),
    );
  }

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("pages")
    .update({
      status: nextStatus,
      reviewer_id: ctx.user.id,
      rejection_reason: nextStatus === "rejected" ? rejectionReason : null,
      ...(nextStatus === "published"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", id)
    .select("slug")
    .maybeSingle();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/content", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `cms.page_${nextStatus}`,
    entityType: "page",
    entityId: id,
    summary: `Transitioned CMS page status to ${nextStatus}`,
    metadata: rejectionReason ? { rejection_reason: rejectionReason } : {},
  });

  revalidatePath("/admin/content");
  if (updated?.slug) {
    revalidatePath(`/p/${updated.slug}`);
  }
  redirect(
    buildAdminRedirectUrl("/admin/content", {
      success: `Page status updated to ${nextStatus.replaceAll("_", " ")}.`,
    }),
  );
}

export async function deleteCmsPageAction(formData: FormData) {
  const ctx = await requirePermission("cms.manage", { redirectOnDenied: false });
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/content", { error: "Missing page ID." }),
    );
  }

  const supabase = await createClient();
  const { data: page } = await supabase
    .from("pages")
    .select("id, title, slug")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("pages").delete().eq("id", id);
  if (error) {
    redirect(buildAdminRedirectUrl("/admin/content", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "cms.page_deleted",
    entityType: "page",
    entityId: id,
    summary: `Deleted CMS page "${page?.title ?? id}"`,
  });

  revalidatePath("/admin/content");
  if (page?.slug) {
    revalidatePath(`/p/${page.slug}`);
  }
  redirect(
    buildAdminRedirectUrl("/admin/content", {
      success: "CMS page deleted.",
    }),
  );
}
