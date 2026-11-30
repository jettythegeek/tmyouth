"use client";

import { useActionState } from "react";
import { Send } from "@/components/icons";
import { submitOpportunityAction } from "@/app/member/opportunities/actions";
import { OPPORTUNITY_CATEGORY_LABELS } from "@/lib/format";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Button, FormField, Input, Select, Textarea } from "@/components/ui";

export function OpportunitySubmitForm() {
  const [state, formAction, isPending] = useActionState(
    submitOpportunityAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <form action={formAction} className="space-y-4">
      <ActionFeedback state={state} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="opp_title"
          label="Opportunity Title"
          required
          error={state.fieldErrors?.title?.[0]}
        >
          <Input
            name="title"
            required
            placeholder="e.g., Graduate Software Engineering Internship"
          />
        </FormField>

        <FormField
          id="opp_organisation"
          label="Organisation / Provider"
          required
          error={state.fieldErrors?.organisation?.[0]}
        >
          <Input
            name="organisation"
            required
            placeholder="e.g., Abia Tech Hub / Estate Cooperative"
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField
          id="opp_category"
          label="Category"
          required
          error={state.fieldErrors?.category?.[0]}
        >
          <Select
            name="category"
            required
            defaultValue="jobs_internships"
            options={Object.entries(OPPORTUNITY_CATEGORY_LABELS).map(
              ([value, label]) => ({ value, label }),
            )}
          />
        </FormField>

        <FormField
          id="opp_work_mode"
          label="Work Mode"
          error={state.fieldErrors?.work_mode?.[0]}
        >
          <Select
            name="work_mode"
            defaultValue="onsite"
            options={[
              { value: "onsite", label: "Onsite" },
              { value: "remote", label: "Remote" },
              { value: "hybrid", label: "Hybrid" },
            ]}
          />
        </FormField>

        <FormField
          id="opp_deadline"
          label="Application Deadline"
          error={state.fieldErrors?.deadline?.[0]}
        >
          <Input name="deadline" type="date" />
        </FormField>
      </div>

      <FormField
        id="opp_description"
        label="Description"
        required
        hint="Include role summary, benefits, or key dates."
        error={state.fieldErrors?.description?.[0]}
      >
        <Textarea name="description" required rows={4} />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="opp_eligibility"
          label="Eligibility Criteria"
          error={state.fieldErrors?.eligibility?.[0]}
        >
          <Input
            name="eligibility"
            placeholder="e.g., Open to Umuahia youth aged 18–35"
          />
        </FormField>

        <FormField
          id="opp_location"
          label="Location"
          error={state.fieldErrors?.location?.[0]}
        >
          <Input name="location" placeholder="e.g., Umuahia / Remote" />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField
          id="opp_application_url"
          label="Application Link"
          error={state.fieldErrors?.application_url?.[0]}
        >
          <Input
            name="application_url"
            type="url"
            placeholder="https://..."
          />
        </FormField>

        <FormField
          id="opp_source_name"
          label="Source Name"
          required
          hint="Where was this verified?"
          error={state.fieldErrors?.source_name?.[0]}
        >
          <Input
            name="source_name"
            required
            placeholder="e.g., Official Company Portal"
          />
        </FormField>

        <FormField
          id="opp_source_url"
          label="Source URL"
          error={state.fieldErrors?.source_url?.[0]}
        >
          <Input name="source_url" type="url" placeholder="https://..." />
        </FormField>
      </div>

      <Button type="submit" loading={isPending} className="w-full sm:w-auto">
        <Send className="size-4 shrink-0" aria-hidden="true" />
        <span>Submit for Moderation</span>
      </Button>
    </form>
  );
}
