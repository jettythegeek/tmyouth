"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasAnyPermission, requireAnyOfficer, requirePermission } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl, createAdminSlug } from "@/components/admin";

const documentSchema = z.object({
  title: z.string().trim().min(3, "Document title is required.").max(180),
  doc_type: z.enum([
    "agenda",
    "minutes",
    "executive_report",
    "resolution",
    "policy",
    "committee_report",
    "project_update",
    "handover",
    "other",
  ]),
  visibility: z.enum(["public", "members", "officers", "restricted"]),
  meeting_date: z.string().trim().optional().or(z.literal("")),
  content_markdown: z.string().trim().min(5, "Document content is required.").max(30000),
});

async function requireDocumentsAccess() {
  const ctx = await requireAnyOfficer();
  if (!hasAnyPermission(ctx.permissions, ["documents.manage", "documents.approve"])) {
    throw new Error("Forbidden: missing documents permissions");
  }
  if (!isFeatureEnabled(ctx.featureFlags, "documents")) {
    throw new Error("Documents module is disabled by feature flag.");
  }
  return ctx;
}

export async function createDocumentAction(formData: FormData) {
  const ctx = await requireDocumentsAccess();
  const parsed = documentSchema.safeParse({
    title: formData.get("title"),
    doc_type: formData.get("doc_type"),
    visibility: formData.get("visibility"),
    meeting_date: formData.get("meeting_date") || "",
    content_markdown: formData.get("content_markdown"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/documents", {
        error: parsed.error.issues[0]?.message ?? "Invalid document input.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: doc, error } = await supabase
    .from("documents")
    .insert({
      slug: createAdminSlug(parsed.data.title),
      title: parsed.data.title,
      doc_type: parsed.data.doc_type,
      visibility: parsed.data.visibility,
      meeting_date: parsed.data.meeting_date || null,
      author_id: ctx.user.id,
      approval_status: "pending_review",
    })
    .select("id")
    .single();

  if (error || !doc) {
    redirect(
      buildAdminRedirectUrl("/admin/documents", {
        error: error?.message ?? "Could not create document.",
      }),
    );
  }

  const { error: verError } = await supabase.from("document_versions").insert({
    document_id: doc.id,
    version_number: 1,
    content_markdown: parsed.data.content_markdown,
    uploaded_by: ctx.user.id,
  });

  if (verError) {
    redirect(
      buildAdminRedirectUrl("/admin/documents", {
        error: `Document record saved, but version v1 failed: ${verError.message}`,
      }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "document.created",
    entityType: "document",
    entityId: doc.id,
    summary: `Created governance document "${parsed.data.title}" (v1)`,
  });

  revalidatePath("/admin/documents");
  revalidatePath("/member/documents");
  redirect(
    buildAdminRedirectUrl("/admin/documents", {
      success: "Governance document saved for review.",
    }),
  );
}

export async function addDocumentVersionAction(formData: FormData) {
  const ctx = await requireDocumentsAccess();
  const documentId = String(formData.get("document_id") ?? "").trim();
  const contentMarkdown = String(formData.get("content_markdown") ?? "").trim();

  if (!documentId || contentMarkdown.length < 5) {
    redirect(
      buildAdminRedirectUrl("/admin/documents", {
        error: "Document ID and version content are required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: versions } = await supabase
    .from("document_versions")
    .select("version_number")
    .eq("document_id", documentId)
    .order("version_number", { ascending: false })
    .limit(1);

  const nextVer = (versions?.[0]?.version_number ?? 0) + 1;
  const { error } = await supabase.from("document_versions").insert({
    document_id: documentId,
    version_number: nextVer,
    content_markdown: contentMarkdown,
    uploaded_by: ctx.user.id,
  });

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/documents", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "document.version_added",
    entityType: "document",
    entityId: documentId,
    summary: `Added document version v${nextVer}`,
  });

  revalidatePath("/admin/documents");
  redirect(
    buildAdminRedirectUrl("/admin/documents", {
      success: `Added version v${nextVer}.`,
    }),
  );
}

export async function approveDocumentAction(formData: FormData) {
  const ctx = await requirePermission("documents.approve", {
    redirectOnDenied: false,
  });
  if (!isFeatureEnabled(ctx.featureFlags, "documents")) {
    throw new Error("Documents module is disabled by feature flag.");
  }

  const documentId = String(formData.get("document_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (
    !documentId ||
    !["approved", "rejected", "archived"].includes(nextStatus)
  ) {
    redirect(
      buildAdminRedirectUrl("/admin/documents", {
        error: "Invalid approval status.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("documents")
    .update({
      approval_status: nextStatus,
      ...(nextStatus === "approved"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", documentId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/documents", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `document.${nextStatus}`,
    entityType: "document",
    entityId: documentId,
    summary: `Updated governance document approval status to ${nextStatus}`,
  });

  revalidatePath("/admin/documents");
  revalidatePath("/member/documents");
  redirect(
    buildAdminRedirectUrl("/admin/documents", {
      success: `Document marked ${nextStatus}.`,
    }),
  );
}

export async function deleteDocumentAction(formData: FormData) {
  const ctx = await requireDocumentsAccess();
  const documentId = String(formData.get("document_id") ?? "").trim();

  if (!documentId) {
    redirect(
      buildAdminRedirectUrl("/admin/documents", {
        error: "Document ID is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("documents").delete().eq("id", documentId);
  if (error) {
    redirect(buildAdminRedirectUrl("/admin/documents", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "document.deleted",
    entityType: "document",
    entityId: documentId,
    summary: "Deleted governance document",
  });

  revalidatePath("/admin/documents");
  revalidatePath("/member/documents");
  redirect(
    buildAdminRedirectUrl("/admin/documents", {
      success: "Governance document deleted.",
    }),
  );
}
