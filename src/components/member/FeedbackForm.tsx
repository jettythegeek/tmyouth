"use client";

import { useActionState } from "react";
import { Send } from "@/components/icons";
import {
  replyToEnquiryAction,
  submitFeedbackAction,
} from "@/app/member/feedback/actions";
import { ENQUIRY_CATEGORY_LABELS } from "@/lib/format";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Button, FormField, Input, Select, Textarea } from "@/components/ui";

export function FeedbackForm({
  defaultName,
  defaultContact,
}: {
  defaultName: string;
  defaultContact: string;
}) {
  const [state, formAction, isPending] = useActionState(
    submitFeedbackAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <form action={formAction} className="space-y-4">
      <ActionFeedback state={state} />
      <input
        type="text"
        name="website_hp"
        tabIndex={-1}
        autoComplete="off"
        className="sr-only"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="fb_name"
          label="Your Name"
          required
          error={state.fieldErrors?.sender_name?.[0]}
        >
          <Input name="sender_name" defaultValue={defaultName} required />
        </FormField>

        <FormField
          id="fb_contact"
          label="Contact Email or Phone"
          required
          error={state.fieldErrors?.sender_contact?.[0]}
        >
          <Input name="sender_contact" defaultValue={defaultContact} required />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="fb_category"
          label="Category"
          required
          error={state.fieldErrors?.category?.[0]}
        >
          <Select
            name="category"
            defaultValue="suggestion"
            options={Object.entries(ENQUIRY_CATEGORY_LABELS).map(
              ([value, label]) => ({ value, label }),
            )}
          />
        </FormField>

        <FormField
          id="fb_subject"
          label="Subject"
          required
          error={state.fieldErrors?.subject?.[0]}
        >
          <Input
            name="subject"
            required
            placeholder="Brief summary of your suggestion or concern"
          />
        </FormField>
      </div>

      <FormField
        id="fb_message"
        label="Message"
        required
        error={state.fieldErrors?.message?.[0]}
      >
        <Textarea
          name="message"
          required
          rows={4}
          placeholder="Share details clearly so the right executive officer can respond..."
        />
      </FormField>

      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas p-3 text-sm text-ink">
        <input
          type="checkbox"
          name="consent_given"
          defaultChecked
          required
          className="mt-1 size-4 shrink-0 accent-forest"
        />
        <span>
          I consent to TPYA officers processing and routing this submission to respond appropriately.
        </span>
      </label>
      {state.fieldErrors?.consent_given?.[0] && (
        <p role="alert" className="text-sm font-medium text-[#b42318]">
          {state.fieldErrors.consent_given[0]}
        </p>
      )}

      <Button type="submit" loading={isPending} className="w-full sm:w-auto">
        <Send className="size-4 shrink-0" aria-hidden="true" />
        <span>Submit Feedback</span>
      </Button>
    </form>
  );
}

export function FeedbackReplyForm({ enquiryId }: { enquiryId: string }) {
  const [state, formAction, isPending] = useActionState(
    replyToEnquiryAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <form action={formAction} className="space-y-3 border-t border-border pt-3">
      <input type="hidden" name="enquiry_id" value={enquiryId} />
      <ActionFeedback state={state} />
      <FormField
        id={`reply_${enquiryId}`}
        label="Add Follow-up Reply"
        error={state.fieldErrors?.body?.[0]}
      >
        <Textarea
          name="body"
          rows={2}
          required
          placeholder="Write a follow-up message..."
        />
      </FormField>
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        loading={isPending}
        className="w-full sm:w-auto"
      >
        Send Reply
      </Button>
    </form>
  );
}
