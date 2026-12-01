"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { buildAdminRedirectUrl } from "@/components/admin";

const settingsSchema = z.object({
  decision_note: z
    .string()
    .trim()
    .min(4, "Provide a brief governance decision note for the audit log.")
    .max(500),
  min_age: z.coerce.number().int().min(13).max(40),
  max_age: z.coerce.number().int().min(18).max(60),
  residency_required: z.boolean(),
  annual_dues_ngn: z.coerce.number().nonnegative().nullable().optional(),
  rules_confirmed: z.boolean(),
  contact_email: z.string().trim().email("Enter a valid email or leave blank.").optional().or(z.literal("")),
  contact_phone: z.string().trim().max(30).optional().or(z.literal("")),
  office_address: z.string().trim().max(300).optional().or(z.literal("")),
  contacts_confirmed: z.boolean(),
  show_verified_impact_stats: z.boolean(),
});

export async function updateGovernanceSettingsAction(formData: FormData) {
  const ctx = await requirePermission("settings.manage", {
    redirectOnDenied: false,
  });

  const rawDues = String(formData.get("annual_dues_ngn") ?? "").trim();
  const parsed = settingsSchema.safeParse({
    decision_note: formData.get("decision_note"),
    min_age: formData.get("min_age") || 18,
    max_age: formData.get("max_age") || 35,
    residency_required: formData.get("residency_required") === "on",
    annual_dues_ngn: rawDues ? Number(rawDues) : null,
    rules_confirmed: formData.get("rules_confirmed") === "on",
    contact_email: formData.get("contact_email") || "",
    contact_phone: formData.get("contact_phone") || "",
    office_address: formData.get("office_address") || "",
    contacts_confirmed: formData.get("contacts_confirmed") === "on",
    show_verified_impact_stats:
      formData.get("show_verified_impact_stats") === "on",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/settings", {
        error: parsed.error.issues[0]?.message ?? "Invalid governance settings.",
      }),
    );
  }

  if (parsed.data.max_age < parsed.data.min_age) {
    redirect(
      buildAdminRedirectUrl("/admin/settings", {
        error: "Maximum age must be greater than or equal to minimum age.",
      }),
    );
  }

  const featureFlagsValue: Json = {
    committees: formData.get("flag_committees") === "on",
    projects: formData.get("flag_projects") === "on",
    documents: formData.get("flag_documents") === "on",
    welfare_cases: formData.get("flag_welfare_cases") === "on",
    dues_and_finance: formData.get("flag_dues_and_finance") === "on",
    polls: formData.get("flag_polls") === "on",
  };

  const contactsValue: Json = {
    email: parsed.data.contact_email || null,
    phone: parsed.data.contact_phone || null,
    office_address: parsed.data.office_address || null,
    confirmed: parsed.data.contacts_confirmed,
  };

  const rulesValue: Json = {
    min_age: parsed.data.min_age,
    max_age: parsed.data.max_age,
    residency_required: parsed.data.residency_required,
    annual_dues_ngn: parsed.data.annual_dues_ngn ?? null,
    confirmed: parsed.data.rules_confirmed,
  };

  const supabase = await createClient();
  const updates: Array<{
    key: string;
    value: Json;
    category: string;
    is_public: boolean;
    updated_by: string;
  }> = [
    {
      key: "feature_flags",
      value: featureFlagsValue,
      category: "features",
      is_public: true,
      updated_by: ctx.user.id,
    },
    {
      key: "show_verified_impact_stats",
      value: parsed.data.show_verified_impact_stats,
      category: "transparency",
      is_public: true,
      updated_by: ctx.user.id,
    },
    {
      key: "official_contacts",
      value: contactsValue,
      category: "contacts",
      is_public: true,
      updated_by: ctx.user.id,
    },
    {
      key: "governance_rules",
      value: rulesValue,
      category: "governance",
      is_public: true,
      updated_by: ctx.user.id,
    },
  ];

  const { error } = await supabase
    .from("site_settings")
    .upsert(updates, { onConflict: "key" });

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/settings", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "settings.governance_updated",
    entityType: "site_settings",
    summary: `Updated governance configuration: ${parsed.data.decision_note}`,
    metadata: {
      feature_flags: featureFlagsValue,
      show_verified_impact_stats: parsed.data.show_verified_impact_stats,
      contacts_confirmed: parsed.data.contacts_confirmed,
      rules_confirmed: parsed.data.rules_confirmed,
    },
  });

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/settings");
  revalidatePath("/", "layout");
  redirect(
    buildAdminRedirectUrl("/admin/settings", {
      success: "Governance settings saved and logged to the decision trail.",
    }),
  );
}

const skillInputSchema = z.object({
  name: z.string().trim().min(2, "Skill name is required.").max(80),
  category: z.string().trim().min(2, "Skill category is required.").max(60),
});

export async function createSkillAction(formData: FormData) {
  const ctx = await requirePermission("settings.manage", {
    redirectOnDenied: false,
  });

  const parsed = skillInputSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/settings", {
        error: parsed.error.issues[0]?.message ?? "Invalid skill details.",
      }),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("skills")
    .insert({
      name: parsed.data.name,
      category: parsed.data.category,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/settings", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "skills.created",
    entityType: "skill",
    entityId: data?.id ?? null,
    summary: `Added skill "${parsed.data.name}" (${parsed.data.category})`,
  });

  revalidatePath("/admin/settings");
  revalidatePath("/join");
  revalidatePath("/member/profile");
  redirect(
    buildAdminRedirectUrl("/admin/settings", {
      success: `Added skill "${parsed.data.name}".`,
    }),
  );
}

export async function deleteSkillAction(formData: FormData) {
  const ctx = await requirePermission("settings.manage", {
    redirectOnDenied: false,
  });
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(
      buildAdminRedirectUrl("/admin/settings", { error: "Missing skill ID." }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("skills").delete().eq("id", id);
  if (error) {
    redirect(buildAdminRedirectUrl("/admin/settings", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "skills.deleted",
    entityType: "skill",
    entityId: id,
    summary: "Deleted skill from taxonomy",
  });

  revalidatePath("/admin/settings");
  revalidatePath("/join");
  revalidatePath("/member/profile");
  redirect(
    buildAdminRedirectUrl("/admin/settings", {
      success: "Skill removed from taxonomy.",
    }),
  );
}
