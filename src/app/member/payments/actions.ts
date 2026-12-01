"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/components/member/actionTypes";

const submitPaymentSchema = z.object({
  obligation_id: z.string().uuid().optional().or(z.literal("")),
  amount_ngn: z.coerce
    .number()
    .positive("Enter a valid payment amount greater than 0.")
    .max(50_000_000, "Amount exceeds maximum allowed."),
  provider: z.enum(["manual", "bank_transfer", "cash_secretariat"]).default("bank_transfer"),
  provider_reference: z
    .string()
    .trim()
    .min(3, "Enter your bank transfer reference, receipt code, or payment narration.")
    .max(120),
});

export async function submitManualPaymentAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await requireAuth("/member/payments");

  if (!isFeatureEnabled(ctx.featureFlags, "dues_and_finance")) {
    return {
      status: "error",
      message: "The Dues & Finance module is currently paused.",
    };
  }

  const parsed = submitPaymentSchema.safeParse({
    obligation_id: formData.get("obligation_id") || "",
    amount_ngn: formData.get("amount_ngn"),
    provider: formData.get("provider") || "bank_transfer",
    provider_reference: formData.get("provider_reference"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Please check your payment details and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();

  let verifiedObligationId: string | null = null;
  if (parsed.data.obligation_id) {
    const { data: ob } = await supabase
      .from("payment_obligations")
      .select("id, user_id, status")
      .eq("id", parsed.data.obligation_id)
      .eq("user_id", ctx.user.id)
      .maybeSingle();

    if (!ob) {
      return {
        status: "error",
        message: "Selected payment obligation was not found on your account.",
      };
    }
    if (ob.status === "paid") {
      return {
        status: "error",
        message: "That payment obligation has already been marked as paid.",
      };
    }
    verifiedObligationId = ob.id;
  }

  const idempotencyKey = `mem-${ctx.user.id.slice(0, 8)}-${Date.now()}`;
  const { error } = await supabase.from("transactions").insert({
    user_id: ctx.user.id,
    obligation_id: verifiedObligationId,
    amount_ngn: parsed.data.amount_ngn,
    currency: "NGN",
    provider: parsed.data.provider,
    provider_reference: parsed.data.provider_reference,
    idempotency_key: idempotencyKey,
    status: "pending",
  });

  if (error) {
    return {
      status: "error",
      message: `Unable to submit payment record: ${error.message}`,
    };
  }

  revalidatePath("/member/payments");
  revalidatePath("/admin/finance");

  return {
    status: "success",
    message:
      "Payment reference submitted! Once the Treasurer verifies your transfer, your official receipt will appear below automatically.",
  };
}
