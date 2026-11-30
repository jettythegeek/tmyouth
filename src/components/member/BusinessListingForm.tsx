"use client";

import * as React from "react";
import { useActionState } from "react";
import { Save, Send } from "@/components/icons";
import { saveBusinessListingAction } from "@/app/member/listings/actions";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Button, FormField, Input, Select, Textarea } from "@/components/ui";

export interface BusinessOption {
  id: string;
  name: string;
  status: string;
}

export interface BusinessListingFormProps {
  businesses: BusinessOption[];
  listing?: {
    id: string;
    business_id: string;
    title: string;
    description: string | null;
    price_ngn: number | null;
    price_on_request: boolean;
    availability: string;
    category: string | null;
    status: string;
  };
}

export function BusinessListingForm({
  businesses,
  listing,
}: BusinessListingFormProps) {
  const [state, formAction, isPending] = useActionState(
    saveBusinessListingAction,
    INITIAL_ACTION_STATE,
  );
  const [priceOnRequest, setPriceOnRequest] = React.useState(
    listing?.price_on_request ?? false,
  );

  const isSuspended = listing?.status === "suspended";

  return (
    <form action={formAction} className="space-y-4">
      {listing && <input type="hidden" name="listing_id" value={listing.id} />}
      <ActionFeedback state={state} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`listing_biz_${listing?.id ?? "new"}`}
          label="Business"
          required
          error={state.fieldErrors?.business_id?.[0]}
        >
          <Select
            name="business_id"
            defaultValue={listing?.business_id ?? businesses[0]?.id ?? ""}
            required
            disabled={isSuspended}
            options={businesses.map((biz) => ({
              value: biz.id,
              label: `${biz.name} (${biz.status.replaceAll("_", " ")})`,
            }))}
          />
        </FormField>

        <FormField
          id={`listing_title_${listing?.id ?? "new"}`}
          label="Product / Service Title"
          required
          error={state.fieldErrors?.title?.[0]}
        >
          <Input
            name="title"
            defaultValue={listing?.title ?? ""}
            required
            disabled={isSuspended}
            placeholder="e.g., Bespoke Ankara Two-Piece"
          />
        </FormField>
      </div>

      <FormField
        id={`listing_desc_${listing?.id ?? "new"}`}
        label="Description"
        error={state.fieldErrors?.description?.[0]}
      >
        <Textarea
          name="description"
          defaultValue={listing?.description ?? ""}
          disabled={isSuspended}
          rows={3}
          placeholder="Specify dimensions, turnaround time, or what is included..."
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField
          id={`listing_price_${listing?.id ?? "new"}`}
          label="Price (NGN)"
          error={state.fieldErrors?.price_ngn?.[0]}
        >
          <Input
            name="price_ngn"
            type="number"
            min={0}
            step="100"
            defaultValue={listing?.price_ngn ?? ""}
            disabled={isSuspended || priceOnRequest}
            placeholder="e.g., 15000"
          />
        </FormField>

        <FormField
          id={`listing_avail_${listing?.id ?? "new"}`}
          label="Availability"
          error={state.fieldErrors?.availability?.[0]}
        >
          <Select
            name="availability"
            defaultValue={listing?.availability ?? "available"}
            disabled={isSuspended}
            options={[
              { value: "available", label: "Available" },
              { value: "limited", label: "Limited Stock / Slots" },
              { value: "by_order", label: "Made to Order" },
              { value: "out_of_stock", label: "Out of Stock" },
            ]}
          />
        </FormField>

        <FormField
          id={`listing_cat_${listing?.id ?? "new"}`}
          label="Sub-category / Tag"
          error={state.fieldErrors?.category?.[0]}
        >
          <Input
            name="category"
            defaultValue={listing?.category ?? ""}
            disabled={isSuspended}
            placeholder="e.g., Catering, Repairs"
          />
        </FormField>
      </div>

      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm font-medium text-ink">
        <input
          type="checkbox"
          name="price_on_request"
          checked={priceOnRequest}
          onChange={(e) => setPriceOnRequest(e.target.checked)}
          disabled={isSuspended}
          className="mt-0.5 size-4 shrink-0 accent-forest"
        />
        <span>Price on request (hide fixed NGN amount)</span>
      </label>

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
          {listing && listing.status !== "archived" && (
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
