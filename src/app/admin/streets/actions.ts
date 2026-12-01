"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasAnyPermission, requireAnyOfficer } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const STREET_ADMIN_PERMISSIONS = [
  "settings.manage",
  "members.manage_status",
  "directory.manage",
] as const;

const createStreetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Street name must be at least 2 characters.")
    .max(120, "Street name must be 120 characters or shorter."),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean().default(true),
});

const updateStreetSchema = z.object({
  id: z.string().uuid("Invalid street ID."),
  name: z
    .string()
    .trim()
    .min(2, "Street name must be at least 2 characters.")
    .max(120, "Street name must be 120 characters or shorter."),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean(),
});

const deleteStreetSchema = z.object({
  id: z.string().uuid("Invalid street ID."),
});

function revalidateStreetPaths() {
  revalidatePath("/admin/streets");
  revalidatePath("/admin/settings");
  revalidatePath("/join");
  revalidatePath("/member/profile");
  revalidatePath("/member/membership");
}

async function requireStreetManager() {
  const ctx = await requireAnyOfficer();
  if (!hasAnyPermission(ctx.permissions, [...STREET_ADMIN_PERMISSIONS])) {
    redirect(
      buildAdminRedirectUrl("/admin/streets", {
        error:
          "Forbidden: managing estate streets requires settings.manage, members.manage_status, or directory.manage.",
      }),
    );
  }
  return ctx;
}

export async function createStreetAction(formData: FormData) {
  const ctx = await requireStreetManager();

  const rawSort = String(formData.get("sort_order") ?? "").trim();
  const parsed = createStreetSchema.safeParse({
    name: formData.get("name") ?? "",
    sort_order: rawSort === "" ? 0 : rawSort,
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/streets", {
        error: parsed.error.issues[0]?.message ?? "Invalid street details.",
      }),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("estate_streets")
    .insert({
      name: parsed.data.name,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active,
    })
    .select("id, name")
    .single();

  if (error) {
    const isDuplicate =
      error.code === "23505" || error.message.toLowerCase().includes("duplicate");
    redirect(
      buildAdminRedirectUrl("/admin/streets", {
        error: isDuplicate
          ? `A street named "${parsed.data.name}" already exists.`
          : error.message,
      }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "streets.created",
    entityType: "estate_street",
    entityId: data?.id ?? null,
    summary: `Added estate street "${parsed.data.name}" (order=${parsed.data.sort_order}, active=${parsed.data.is_active})`,
  });

  revalidateStreetPaths();
  redirect(
    buildAdminRedirectUrl("/admin/streets", {
      success: `Added street "${parsed.data.name}".`,
    }),
  );
}

export async function updateStreetAction(formData: FormData) {
  const ctx = await requireStreetManager();

  const rawSort = String(formData.get("sort_order") ?? "").trim();
  const parsed = updateStreetSchema.safeParse({
    id: formData.get("id") ?? "",
    name: formData.get("name") ?? "",
    sort_order: rawSort === "" ? 0 : rawSort,
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/streets", {
        error: parsed.error.issues[0]?.message ?? "Invalid street update.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("estate_streets")
    .update({
      name: parsed.data.name,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active,
    })
    .eq("id", parsed.data.id);

  if (error) {
    const isDuplicate =
      error.code === "23505" || error.message.toLowerCase().includes("duplicate");
    redirect(
      buildAdminRedirectUrl("/admin/streets", {
        error: isDuplicate
          ? `Another street named "${parsed.data.name}" already exists.`
          : error.message,
      }),
    );
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "streets.updated",
    entityType: "estate_street",
    entityId: parsed.data.id,
    summary: `Updated estate street "${parsed.data.name}" (order=${parsed.data.sort_order}, active=${parsed.data.is_active})`,
  });

  revalidateStreetPaths();
  redirect(
    buildAdminRedirectUrl("/admin/streets", {
      success: `Saved changes to "${parsed.data.name}".`,
    }),
  );
}

export async function deleteStreetAction(formData: FormData) {
  const ctx = await requireStreetManager();

  const parsed = deleteStreetSchema.safeParse({
    id: formData.get("id") ?? "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/streets", {
        error: parsed.error.issues[0]?.message ?? "Missing street ID.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("estate_streets")
    .select("name")
    .eq("id", parsed.data.id)
    .maybeSingle();

  const { error } = await supabase
    .from("estate_streets")
    .delete()
    .eq("id", parsed.data.id);

  if (error) {
    redirect(
      buildAdminRedirectUrl("/admin/streets", {
        error: error.message,
      }),
    );
  }

  const removedName = existing?.name ?? "Unknown street";
  await recordAuditLog({
    actorId: ctx.user.id,
    action: "streets.deleted",
    entityType: "estate_street",
    entityId: parsed.data.id,
    summary: `Removed estate street "${removedName}"`,
  });

  revalidateStreetPaths();
  redirect(
    buildAdminRedirectUrl("/admin/streets", {
      success: `Removed street "${removedName}".`,
    }),
  );
}
