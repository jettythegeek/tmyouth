"use client";

import { useActionState } from "react";
import { Send } from "@/components/icons";
import { submitClarificationResponseAction } from "@/app/member/membership/actions";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Button, FormField, Input, Select, Textarea } from "@/components/ui";
import {
  buildStreetSelectOptions,
  matchCanonicalStreetName,
  type EstateStreetOption,
} from "@/lib/streets";

export interface ClarificationResponseFormProps {
  applicationId: string;
  initialPhone?: string | null;
  initialStreetName?: string | null;
  initialHouseNumber?: string | null;
  streets: EstateStreetOption[];
}

export function ClarificationResponseForm({
  applicationId,
  initialPhone,
  initialStreetName,
  initialHouseNumber,
  streets,
}: ClarificationResponseFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitClarificationResponseAction,
    INITIAL_ACTION_STATE,
  );
  const streetOptions = buildStreetSelectOptions(streets, initialStreetName);
  const defaultStreetName = matchCanonicalStreetName(
    streets,
    initialStreetName,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="application_id" value={applicationId} />
      <ActionFeedback state={state} />

      <FormField
        id="response_note"
        label="Your Clarification Response"
        required
        hint="Address the question raised by the Membership Secretary."
        error={state.fieldErrors?.response_note?.[0]}
      >
        <Textarea
          name="response_note"
          required
          rows={4}
          placeholder="Provide additional details about your Trademore Estate residency or eligibility..."
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <FormField id="clarify_phone" label="Phone (if updating)">
          <Input
            name="phone"
            type="tel"
            defaultValue={initialPhone ?? ""}
          />
        </FormField>
        <FormField id="clarify_street" label="Street (if updating)">
          <Select
            name="street_name"
            defaultValue={defaultStreetName}
            placeholder="Select your street..."
            options={streetOptions}
          />
        </FormField>
        <FormField id="clarify_house" label="House / Plot No. (if updating)">
          <Input
            name="house_number"
            defaultValue={initialHouseNumber ?? ""}
          />
        </FormField>
      </div>

      <Button type="submit" loading={isPending} className="w-full sm:w-auto">
        <Send className="size-4 shrink-0" aria-hidden="true" />
        <span>Submit Clarification &amp; Resubmit Application</span>
      </Button>
    </form>
  );
}
