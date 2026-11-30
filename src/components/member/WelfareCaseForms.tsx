"use client";

import { useActionState } from "react";
import { Lock, Send } from "@/components/icons";
import {
  addWelfareFollowUpNoteAction,
  submitWelfareCaseAction,
} from "@/app/member/welfare/actions";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Button, FormField, Input, Select, Textarea } from "@/components/ui";

export function WelfareRequestForm() {
  const [state, formAction, isPending] = useActionState(
    submitWelfareCaseAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <form action={formAction} className="space-y-4">
      <ActionFeedback state={state} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="welfare_subject"
          label="Subject"
          required
          error={state.fieldErrors?.subject?.[0]}
        >
          <Input
            name="subject"
            required
            placeholder="Brief title of your welfare support request"
          />
        </FormField>

        <FormField
          id="welfare_urgency"
          label="Urgency Level"
          error={state.fieldErrors?.urgency?.[0]}
        >
          <Select
            name="urgency"
            defaultValue="normal"
            options={[
              { value: "low", label: "Low" },
              { value: "normal", label: "Normal" },
              { value: "high", label: "High" },
              { value: "urgent", label: "Urgent" },
            ]}
          />
        </FormField>
      </div>

      <FormField
        id="welfare_summary"
        label="Confidential Details"
        required
        hint="Only designated TPYA Welfare Officers can view this request."
        error={state.fieldErrors?.summary?.[0]}
      >
        <Textarea
          name="summary"
          required
          rows={4}
          placeholder="Describe the support needed..."
        />
      </FormField>

      <Button type="submit" loading={isPending} className="w-full sm:w-auto">
        <Lock className="size-4 shrink-0" aria-hidden="true" />
        <span>Submit Confidential Welfare Request</span>
      </Button>
    </form>
  );
}

export function WelfareFollowUpForm({ caseId }: { caseId: string }) {
  const [state, formAction, isPending] = useActionState(
    addWelfareFollowUpNoteAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <form action={formAction} className="space-y-3 border-t border-border pt-3">
      <input type="hidden" name="case_id" value={caseId} />
      <ActionFeedback state={state} />
      <FormField
        id={`welfare_note_${caseId}`}
        label="Add Follow-up Note"
        error={state.fieldErrors?.note?.[0]}
      >
        <Textarea
          name="note"
          rows={2}
          required
          placeholder="Share an update with the assigned welfare officer..."
        />
      </FormField>
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        loading={isPending}
        className="w-full sm:w-auto"
      >
        <Send className="size-4 shrink-0" aria-hidden="true" />
        <span>Send Note</span>
      </Button>
    </form>
  );
}
