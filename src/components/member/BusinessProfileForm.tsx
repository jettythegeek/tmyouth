"use client";

import { useActionState } from "react";
import { Save, Send } from "@/components/icons";
import { saveBusinessProfileAction } from "@/app/member/businesses/actions";
import { BUSINESS_CATEGORY_LABELS } from "@/lib/format";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Button, FormField, Input, Select, Textarea } from "@/components/ui";

export interface BusinessProfileFormProps {
  business?: {
    id: string;
    name: string;
    category: string;
    description: string;
    service_area: string | null;
    opening_hours: string | null;
    public_phone: string | null;
    public_whatsapp: string | null;
    public_email: string | null;
    website_url: string | null;
    contact_consent_given: boolean;
    status: string;
  };
}

export function BusinessProfileForm({ business }: BusinessProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    saveBusinessProfileAction,
    INITIAL_ACTION_STATE,
  );

  const isSuspended = business?.status === "suspended";

  return (
    <form action={formAction} className="space-y-4">
      {business && <input type="hidden" name="business_id" value={business.id} />}
      <ActionFeedback state={state} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`biz_name_${business?.id ?? "new"}`}
          label="Business Name"
          required
          error={state.fieldErrors?.name?.[0]}
        >
          <Input
            name="name"
            defaultValue={business?.name ?? ""}
            required
            disabled={isSuspended}
            placeholder="e.g., Trademore Fresh Kitchen"
          />
        </FormField>

        <FormField
          id={`biz_cat_${business?.id ?? "new"}`}
          label="Category"
          required
          error={state.fieldErrors?.category?.[0]}
        >
          <Select
            name="category"
            defaultValue={business?.category ?? "other"}
            disabled={isSuspended}
            options={Object.entries(BUSINESS_CATEGORY_LABELS).map(
              ([value, label]) => ({ value, label }),
            )}
          />
        </FormField>
      </div>

      <FormField
        id={`biz_desc_${business?.id ?? "new"}`}
        label="Business Description"
        required
        hint="Describe your services, specialties, and delivery coverage (min 20 characters)."
        error={state.fieldErrors?.description?.[0]}
      >
        <Textarea
          name="description"
          defaultValue={business?.description ?? ""}
          required
          disabled={isSuspended}
          rows={4}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`biz_area_${business?.id ?? "new"}`}
          label="Service Area"
          error={state.fieldErrors?.service_area?.[0]}
        >
          <Input
            name="service_area"
            defaultValue={business?.service_area ?? ""}
            disabled={isSuspended}
            placeholder="e.g., Trademore Estate, Ubani & Umuahia"
          />
        </FormField>

        <FormField
          id={`biz_hours_${business?.id ?? "new"}`}
          label="Opening Hours"
          error={state.fieldErrors?.opening_hours?.[0]}
        >
          <Input
            name="opening_hours"
            defaultValue={business?.opening_hours ?? ""}
            disabled={isSuspended}
            placeholder="e.g., Mon–Sat, 8:00 AM – 6:00 PM"
          />
        </FormField>
      </div>

      <div className="rounded-2xl border border-border bg-canvas p-3.5 sm:p-4 space-y-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink">
            Public Contact Details (Consent Required)
          </p>
          <p className="text-xs text-muted leading-relaxed">
            Your private phone/email is never shown automatically. Only contacts below are published in the directory when you tick consent.
          </p>
        </div>

        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-3 text-sm text-ink">
          <input
            type="checkbox"
            name="contact_consent_given"
            defaultChecked={business?.contact_consent_given ?? false}
            disabled={isSuspended}
            className="mt-1 size-4 shrink-0 accent-forest"
          />
          <span>
            I explicitly consent to displaying the business phone, WhatsApp number, and email below publicly on the TPYA Youth Marketplace.
          </span>
        </label>
        {state.fieldErrors?.contact_consent_given?.[0] && (
          <p role="alert" className="text-sm font-medium text-[#b42318]">
            {state.fieldErrors.contact_consent_given[0]}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id={`biz_phone_${business?.id ?? "new"}`}
            label="Public Phone"
            error={state.fieldErrors?.public_phone?.[0]}
          >
            <Input
              name="public_phone"
              type="tel"
              defaultValue={business?.public_phone ?? ""}
              disabled={isSuspended}
              placeholder="e.g., 0803 000 0000"
            />
          </FormField>

          <FormField
            id={`biz_whatsapp_${business?.id ?? "new"}`}
            label="Public WhatsApp Number"
            error={state.fieldErrors?.public_whatsapp?.[0]}
          >
            <Input
              name="public_whatsapp"
              type="tel"
              defaultValue={business?.public_whatsapp ?? ""}
              disabled={isSuspended}
              placeholder="e.g., 0803 000 0000"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id={`biz_email_${business?.id ?? "new"}`}
            label="Public Business Email"
            error={state.fieldErrors?.public_email?.[0]}
          >
            <Input
              name="public_email"
              type="email"
              defaultValue={business?.public_email ?? ""}
              disabled={isSuspended}
              placeholder="hello@yourbusiness.ng"
            />
          </FormField>

          <FormField
            id={`biz_web_${business?.id ?? "new"}`}
            label="Website / Portfolio URL"
            error={state.fieldErrors?.website_url?.[0]}
          >
            <Input
              name="website_url"
              type="url"
              defaultValue={business?.website_url ?? ""}
              disabled={isSuspended}
              placeholder="https://..."
            />
          </FormField>
        </div>
      </div>

      {!isSuspended && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Button
            type="submit"
            name="intent"
            value="pending_review"
            loading={isPending}
            className="w-full sm:w-auto"
          >
            <Send className="size-4 shrink-0" aria-hidden="true" />
            <span>Submit for Review</span>
          </Button>
          <Button
            type="submit"
            name="intent"
            value="draft"
            variant="secondary"
            loading={isPending}
            className="w-full sm:w-auto"
          >
            <Save className="size-4 shrink-0" aria-hidden="true" />
            <span>Save Draft</span>
          </Button>
          {business && business.status !== "archived" && (
            <Button
              type="submit"
              name="intent"
              value="archived"
              variant="outline"
              loading={isPending}
              className="w-full sm:w-auto"
            >
              Archive
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
