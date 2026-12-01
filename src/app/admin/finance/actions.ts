"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createNotification, recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildAdminRedirectUrl } from "@/components/admin";

const scheduleSchema = z.object({
  title: z.string().trim().min(3, "Schedule title is required.").max(160),
  kind: z.enum(["dues", "levy", "donation_campaign"]),
  amount_ngn: z.coerce.number().nonnegative("Amount must be 0 or greater."),
  due_date: z.string().trim().optional().or(z.literal("")),
  approval_reference: z.string().trim().max(120).optional().or(z.literal("")),
  is_active: z.boolean().default(false),
});

const ledgerSchema = z.object({
  entry_type: z.enum(["income", "expenditure"]),
  category: z.string().trim().min(2, "Category is required.").max(80),
  description: z.string().trim().min(4, "Description is required.").max(400),
  amount_ngn: z.coerce.number().positive("Amount must be greater than zero."),
  reference_code: z.string().trim().max(80).optional().or(z.literal("")),
  occurred_at: z.string().trim().optional().or(z.literal("")),
});

async function requireFinanceManagerAndFlag() {
  const ctx = await requirePermission("finance.manage", {
    redirectOnDenied: false,
  });
  if (!isFeatureEnabled(ctx.featureFlags, "dues_and_finance")) {
    throw new Error("Finance module is disabled by feature flag.");
  }
  return ctx;
}

export async function createDuesScheduleAction(formData: FormData) {
  const ctx = await requireFinanceManagerAndFlag();
  const parsed = scheduleSchema.safeParse({
    title: formData.get("title"),
    kind: formData.get("kind"),
    amount_ngn: formData.get("amount_ngn"),
    due_date: formData.get("due_date") || "",
    approval_reference: formData.get("approval_reference") || "",
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: parsed.error.issues[0]?.message ?? "Invalid dues schedule.",
      }),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dues_schedules")
    .insert({
      title: parsed.data.title,
      kind: parsed.data.kind,
      amount_ngn: parsed.data.amount_ngn,
      due_date: parsed.data.due_date || null,
      approval_reference: parsed.data.approval_reference || null,
      is_active: parsed.data.is_active,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "finance.schedule_created",
    entityType: "dues_schedule",
    entityId: data?.id ?? null,
    summary: `Created dues schedule "${parsed.data.title}" (NGN ${parsed.data.amount_ngn})`,
  });

  revalidatePath("/admin/finance");
  redirect(
    buildAdminRedirectUrl("/admin/finance", {
      success: "Dues schedule created.",
    }),
  );
}

export async function toggleDuesScheduleAction(formData: FormData) {
  const ctx = await requireFinanceManagerAndFlag();
  const id = String(formData.get("id") ?? "").trim();
  const nextActive = formData.get("next_active") === "true";

  if (!id) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: "Missing schedule ID." }));
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("dues_schedules")
    .update({ is_active: nextActive })
    .eq("id", id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: nextActive ? "finance.schedule_activated" : "finance.schedule_deactivated",
    entityType: "dues_schedule",
    entityId: id,
    summary: `${nextActive ? "Activated" : "Deactivated"} dues schedule`,
  });

  revalidatePath("/admin/finance");
  redirect(
    buildAdminRedirectUrl("/admin/finance", {
      success: `Schedule ${nextActive ? "activated" : "paused"}.`,
    }),
  );
}

export async function recordLedgerEntryAction(formData: FormData) {
  const ctx = await requireFinanceManagerAndFlag();
  const parsed = ledgerSchema.safeParse({
    entry_type: formData.get("entry_type"),
    category: formData.get("category"),
    description: formData.get("description"),
    amount_ngn: formData.get("amount_ngn"),
    reference_code: formData.get("reference_code") || "",
    occurred_at: formData.get("occurred_at") || "",
  });

  if (!parsed.success) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: parsed.error.issues[0]?.message ?? "Invalid ledger entry.",
      }),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ledger_entries")
    .insert({
      entry_type: parsed.data.entry_type,
      category: parsed.data.category,
      description: parsed.data.description,
      amount_ngn: parsed.data.amount_ngn,
      reference_code: parsed.data.reference_code || null,
      occurred_at: parsed.data.occurred_at || new Date().toISOString().slice(0, 10),
      recorded_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `finance.ledger_${parsed.data.entry_type}_recorded`,
    entityType: "ledger_entry",
    entityId: data?.id ?? null,
    summary: `Recorded append-only ${parsed.data.entry_type} entry: NGN ${parsed.data.amount_ngn} (${parsed.data.category})`,
  });

  revalidatePath("/admin/finance");
  redirect(
    buildAdminRedirectUrl("/admin/finance", {
      success: "Append-only ledger entry recorded.",
    }),
  );
}

export async function reverseLedgerEntryAction(formData: FormData) {
  const ctx = await requireFinanceManagerAndFlag();
  const entryId = String(formData.get("entry_id") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();

  if (!entryId || reason.length < 4) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: "Entry ID and reversal reason (min 4 characters) are required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: original } = await supabase
    .from("ledger_entries")
    .select("*")
    .eq("id", entryId)
    .maybeSingle();

  if (!original) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: "Ledger entry not found." }));
  }

  if (original.entry_type === "reversal") {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: "Cannot reverse a reversal entry.",
      }),
    );
  }

  const { data: rev, error } = await supabase
    .from("ledger_entries")
    .insert({
      entry_type: "reversal",
      category: original.category,
      description: `REVERSAL (${original.entry_type}): ${reason}`,
      amount_ngn: -Math.abs(Number(original.amount_ngn)),
      reference_code: original.reference_code,
      reverses_entry_id: original.id,
      recorded_by: ctx.user.id,
      occurred_at: new Date().toISOString().slice(0, 10),
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "finance.ledger_reversed",
    entityType: "ledger_entry",
    entityId: rev?.id ?? null,
    summary: `Recorded reversal entry for ledger ${original.id}: ${reason}`,
    metadata: { reverses_entry_id: original.id },
  });

  revalidatePath("/admin/finance");
  redirect(
    buildAdminRedirectUrl("/admin/finance", {
      success: "Reversal entry appended to ledger.",
    }),
  );
}

export async function verifyManualTransactionAction(formData: FormData) {
  const ctx = await requireFinanceManagerAndFlag();
  const transactionId = String(formData.get("transaction_id") ?? "").trim();
  const nextStatus = String(formData.get("next_status") ?? "").trim();

  if (!transactionId || !["succeeded", "failed"].includes(nextStatus)) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: "Invalid transaction verification action.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: tx } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", transactionId)
    .maybeSingle();

  if (!tx) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: "Transaction not found." }));
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from("transactions")
    .update({
      status: nextStatus,
      verified_by: ctx.user.id,
      ...(nextStatus === "succeeded" ? { paid_at: nowIso } : {}),
    })
    .eq("id", tx.id);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: error.message }));
  }

  if (nextStatus === "succeeded") {
    if (tx.obligation_id) {
      const { error: obErr } = await supabase
        .from("payment_obligations")
        .update({ status: "paid" })
        .eq("id", tx.obligation_id);
      if (obErr) {
        console.error("Failed to mark obligation paid:", obErr.message);
      }
    }

    const receiptNumber = `TPYA-RCT-${Date.now().toString().slice(-6)}`;
    const { error: rctErr } = await supabase.from("receipts").upsert(
      {
        transaction_id: tx.id,
        receipt_number: receiptNumber,
        user_id: tx.user_id,
        amount_ngn: tx.amount_ngn,
        issued_at: nowIso,
      },
      { onConflict: "transaction_id" },
    );
    if (rctErr) {
      console.error("Failed to upsert receipt:", rctErr.message);
    }

    // Record corresponding append-only income entry in the ledger
    const ledgerRef = tx.provider_reference || receiptNumber;
    const { error: ledgerErr } = await supabase.from("ledger_entries").insert({
      entry_type: "income",
      category: "Verified Member Payment",
      description: `Verified ${tx.provider} payment (${ledgerRef})`,
      amount_ngn: Number(tx.amount_ngn),
      reference_code: ledgerRef,
      occurred_at: nowIso.slice(0, 10),
      recorded_by: ctx.user.id,
    });
    if (ledgerErr) {
      console.error("Failed to append income ledger entry:", ledgerErr.message);
    }

    if (tx.user_id) {
      await createNotification({
        userId: tx.user_id,
        title: "Payment Verified & Receipt Issued",
        body: `Your payment of NGN ${Number(tx.amount_ngn).toLocaleString("en-NG")} has been verified (Receipt ${receiptNumber}).`,
        category: "system",
        linkUrl: "/member/payments",
      });
    }
  } else if (tx.user_id) {
    await createNotification({
      userId: tx.user_id,
      title: "Payment Verification Update",
      body: `Your submitted payment of NGN ${Number(tx.amount_ngn).toLocaleString("en-NG")} could not be verified. Please contact the Treasurer.`,
      category: "system",
      linkUrl: "/member/payments",
    });
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: `finance.transaction_${nextStatus}`,
    entityType: "transaction",
    entityId: tx.id,
    summary: `Manually verified transaction as ${nextStatus} (NGN ${tx.amount_ngn})`,
  });

  revalidatePath("/admin/finance");
  revalidatePath("/member/payments");
  redirect(
    buildAdminRedirectUrl("/admin/finance", {
      success: `Transaction marked ${nextStatus}.`,
    }),
  );
}

export async function createFinancialReportAction(formData: FormData) {
  const ctx = await requireFinanceManagerAndFlag();
  const title = String(formData.get("title") ?? "").trim();
  const periodLabel = String(formData.get("period_label") ?? "").trim();
  const publishNow = formData.get("publish_now") === "on";

  if (title.length < 3 || periodLabel.length < 2) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: "Report title and period label are required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: entries } = await supabase
    .from("ledger_entries")
    .select("id, entry_type, amount_ngn, reverses_entry_id");

  const entryTypeById = new Map(
    (entries ?? []).map((e) => [e.id, e.entry_type]),
  );

  let totalIncome = 0;
  let totalExpenditure = 0;
  for (const row of entries ?? []) {
    const amt = Number(row.amount_ngn) || 0;
    if (row.entry_type === "income") {
      totalIncome += amt;
    } else if (row.entry_type === "expenditure") {
      totalExpenditure += amt;
    } else if (row.entry_type === "reversal") {
      const reversedType = row.reverses_entry_id
        ? entryTypeById.get(row.reverses_entry_id)
        : undefined;
      if (reversedType === "expenditure") {
        totalExpenditure += amt; // amt is negative, so it reduces expenditure
      } else {
        totalIncome += amt; // amt is negative, so it reduces income
      }
    }
  }

  const { data, error } = await supabase
    .from("financial_reports")
    .insert({
      title,
      period_label: periodLabel,
      total_income_ngn: Math.max(0, totalIncome),
      total_expenditure_ngn: Math.max(0, totalExpenditure),
      status: publishNow ? "published" : "draft",
      approved_by: publishNow ? ctx.user.id : null,
      published_at: publishNow ? new Date().toISOString() : null,
      summary: {
        net_balance_ngn: totalIncome - totalExpenditure,
        entry_count: entries?.length ?? 0,
      },
    })
    .select("id")
    .single();

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "finance.report_created",
    entityType: "financial_report",
    entityId: data?.id ?? null,
    summary: `Generated financial report "${title}" (${periodLabel})`,
  });

  revalidatePath("/admin/finance");
  redirect(
    buildAdminRedirectUrl("/admin/finance", {
      success: "Financial report generated.",
    }),
  );
}

export async function publishFinancialReportAction(formData: FormData) {
  const ctx = await requireFinanceManagerAndFlag();
  const reportId = String(formData.get("report_id") ?? "").trim();

  if (!reportId) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: "Report ID is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("financial_reports")
    .update({
      status: "published",
      approved_by: ctx.user.id,
      published_at: new Date().toISOString(),
    })
    .eq("id", reportId);

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: error.message }));
  }

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "finance.report_published",
    entityType: "financial_report",
    entityId: reportId,
    summary: "Published financial report snapshot",
  });

  revalidatePath("/admin/finance");
  revalidatePath("/member/payments");
  redirect(
    buildAdminRedirectUrl("/admin/finance", {
      success: "Financial report published.",
    }),
  );
}

export async function assignPaymentObligationsAction(formData: FormData) {
  const ctx = await requireFinanceManagerAndFlag();
  const scheduleId = String(formData.get("schedule_id") ?? "").trim();

  if (!scheduleId) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: "Dues schedule ID is required.",
      }),
    );
  }

  const supabase = await createClient();
  const { data: schedule } = await supabase
    .from("dues_schedules")
    .select("id, title, amount_ngn, due_date, is_active")
    .eq("id", scheduleId)
    .maybeSingle();

  if (!schedule) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        error: "Dues schedule not found.",
      }),
    );
  }

  const [{ data: activeMembers }, { data: existingObligations }] =
    await Promise.all([
      supabase
        .from("member_profiles")
        .select("id")
        .eq("membership_status", "verified"),
      supabase
        .from("payment_obligations")
        .select("user_id")
        .eq("schedule_id", schedule.id),
    ]);

  const alreadyAssigned = new Set(
    (existingObligations ?? []).map((o) => o.user_id),
  );
  const targetUserIds = (activeMembers ?? [])
    .map((m) => m.id)
    .filter((uid) => !alreadyAssigned.has(uid));

  if (targetUserIds.length === 0) {
    redirect(
      buildAdminRedirectUrl("/admin/finance", {
        success: `All active members already have "${schedule.title}" assigned.`,
      }),
    );
  }

  const { error } = await supabase.from("payment_obligations").insert(
    targetUserIds.map((uid) => ({
      schedule_id: schedule.id,
      user_id: uid,
      amount_ngn: schedule.amount_ngn,
      due_date: schedule.due_date,
      status: "unpaid",
    })),
  );

  if (error) {
    redirect(buildAdminRedirectUrl("/admin/finance", { error: error.message }));
  }

  // Notify newly assigned members
  await supabase.from("notifications").insert(
    targetUserIds.map((uid) => ({
      user_id: uid,
      title: `New Dues Schedule: ${schedule.title}`,
      body: `A payment obligation of NGN ${Number(schedule.amount_ngn).toLocaleString("en-NG")} has been assigned to your account. Open Dues & Receipts to submit payment.`,
      category: "system",
      link_url: "/member/payments",
    })),
  );

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "finance.obligations_assigned",
    entityType: "dues_schedule",
    entityId: schedule.id,
    summary: `Assigned "${schedule.title}" to ${targetUserIds.length} active members`,
    metadata: { assigned_count: targetUserIds.length },
  });

  revalidatePath("/admin/finance");
  revalidatePath("/member/payments");
  redirect(
    buildAdminRedirectUrl("/admin/finance", {
      success: `Assigned "${schedule.title}" to ${targetUserIds.length} active member${targetUserIds.length === 1 ? "" : "s"}.`,
    }),
  );
}
