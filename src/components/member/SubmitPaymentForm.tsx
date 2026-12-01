"use client";

import * as React from "react";
import { useActionState } from "react";
import { Send } from "@/components/icons";
import { Button, FormField, Input, Select } from "@/components/ui";
import { ActionFeedback } from "@/components/member/ActionFeedback";
import { INITIAL_ACTION_STATE } from "@/components/member/actionTypes";
import { submitManualPaymentAction } from "@/app/member/payments/actions";

export interface UnpaidObligationOption {
  id: string;
  label: string;
  amountNgn: number;
}

export function SubmitPaymentForm({
  obligations,
}: {
  obligations: UnpaidObligationOption[];
}) {
  const [state, formAction, isPending] = useActionState(
    submitManualPaymentAction,
    INITIAL_ACTION_STATE,
  );
  const [selectedObligationId, setSelectedObligationId] = React.useState(
    obligations[0]?.id ?? "",
  );
  const [amount, setAmount] = React.useState(
    obligations[0] ? String(obligations[0].amountNgn) : "",
  );

  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
    }
  }, [state.status]);

  const handleObligationChange = (nextId: string) => {
    setSelectedObligationId(nextId);
    const found = obligations.find((o) => o.id === nextId);
    if (found) {
      setAmount(String(found.amountNgn));
    }
  };

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <div className="sm:col-span-2">
        <ActionFeedback state={state} />
      </div>

      {obligations.length > 0 && (
        <FormField
          id="pay-obligation"
          label="Apply to Payment Obligation (Optional)"
          className="sm:col-span-2"
        >
          <Select
            name="obligation_id"
            value={selectedObligationId}
            onChange={(e) => handleObligationChange(e.target.value)}
            options={[
              { value: "", label: "General / Unlinked Dues or Contribution" },
              ...obligations.map((o) => ({ value: o.id, label: o.label })),
            ]}
          />
        </FormField>
      )}

      <FormField
        id="pay-amount"
        label="Amount Paid (NGN)"
        required
        error={state.fieldErrors?.amount_ngn?.[0]}
      >
        <Input
          name="amount_ngn"
          type="number"
          min={1}
          step="1"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="e.g. 2000"
        />
      </FormField>

      <FormField id="pay-channel" label="Payment Method" required>
        <Select
          name="provider"
          defaultValue="bank_transfer"
          options={[
            { value: "bank_transfer", label: "Bank Transfer" },
            { value: "cash_secretariat", label: "Cash at Secretariat" },
            { value: "manual", label: "Other Verified Channel" },
          ]}
        />
      </FormField>

      <FormField
        id="pay-ref"
        label="Transfer Reference / Receipt Note"
        required
        className="sm:col-span-2"
        error={state.fieldErrors?.provider_reference?.[0]}
      >
        <Input
          name="provider_reference"
          required
          placeholder="e.g. GTB-TRF-904821 / Paid by Ada on 01 Dec"
        />
      </FormField>

      <div className="sm:col-span-2">
        <Button
          type="submit"
          variant="orange"
          pill
          loading={isPending}
          className="w-full sm:w-auto"
        >
          <Send className="size-4" aria-hidden="true" />
          <span>Submit Payment for Verification</span>
        </Button>
      </div>
    </form>
  );
}
