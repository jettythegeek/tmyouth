"use client";

import * as React from "react";
import { AutoHeight } from "@/components/animate-ui";
import { ChevronDown, Flag } from "@/components/icons";
import {
  submitListingReportAction,
  type MarketplaceActionState,
} from "@/app/marketplace/actions";
import {
  Button,
  FormField,
  Select,
  Textarea,
  ToastBanner,
} from "@/components/ui";

export interface ListingSummaryOption {
  id: string;
  title: string;
}

export interface ListingReportFormProps {
  businessId: string;
  businessName: string;
  slug: string;
  listings: ListingSummaryOption[];
}

const REPORT_REASONS = [
  { value: "Misleading information", label: "Misleading or inaccurate information" },
  { value: "Unreachable or inactive contact", label: "Unreachable or inactive contact" },
  { value: "Inappropriate content", label: "Inappropriate or offensive content" },
  { value: "Prohibited item or service", label: "Prohibited item or service" },
  { value: "Suspected scam or fraud", label: "Suspected scam or impersonation" },
  { value: "Other concern", label: "Other moderation concern" },
];

export function ListingReportForm({
  businessId,
  businessName,
  slug,
  listings,
}: ListingReportFormProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedListingId, setSelectedListingId] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [details, setDetails] = React.useState("");
  const panelId = React.useId();

  const [state, formAction, isPending] = React.useActionState<
    MarketplaceActionState | null,
    FormData
  >(async (prevState, formData) => {
    const res = await submitListingReportAction(prevState, formData);
    if (res.ok) {
      setSelectedListingId("");
      setReason("");
      setDetails("");
    }
    return res;
  }, null);

  return (
    <section
      aria-labelledby="report-listing-heading"
      className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-xs"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="report-listing-heading" className="font-display text-base font-semibold text-ink">
            Notice an issue with {businessName}?
          </h2>
          <p className="text-xs sm:text-sm text-muted">
            Flag inaccurate details, unreachable contacts, or policy concerns to TPYA
            moderators.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((prev) => !prev)}
        >
          <Flag className="size-4 shrink-0" aria-hidden="true" />
          <span>{open ? "Hide Report Form" : "Report Business or Listing"}</span>
          <ChevronDown
            className={[
              "size-4 shrink-0 transition-transform",
              open ? "rotate-180" : "",
            ].join(" ")}
            aria-hidden="true"
          />
        </Button>
      </div>

      <AutoHeight deps={[open, Boolean(state?.message)]}>
        {open && (
          <form
            id={panelId}
            action={formAction}
            className="mt-4 space-y-4 border-t border-border pt-4"
          >
          <input type="hidden" name="business_id" value={businessId} />
          <input type="hidden" name="slug" value={slug} />

          {listings.length > 0 && (
            <FormField
              id="report-listing-id"
              label="Specific item or service (optional)"
            >
              <Select
                id="report-listing-id"
                name="listing_id"
                value={selectedListingId}
                onChange={(e) => setSelectedListingId(e.target.value)}
                placeholder="Entire business profile"
                options={listings.map((item) => ({
                  value: item.id,
                  label: item.title,
                }))}
              />
            </FormField>
          )}

          <FormField
            id="report-reason"
            label="Reason for report"
            error={state?.fieldErrors?.reason}
            required
          >
            <Select
              id="report-reason"
              name="reason"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Select a reason..."
              options={REPORT_REASONS}
              hasError={Boolean(state?.fieldErrors?.reason)}
            />
          </FormField>

          <FormField
            id="report-details"
            label="Additional details (optional)"
            hint="Provide context to help moderators verify the report."
            error={state?.fieldErrors?.details}
          >
            <Textarea
              id="report-details"
              name="details"
              rows={3}
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share what happened or which detail is outdated..."
              hasError={Boolean(state?.fieldErrors?.details)}
            />
          </FormField>

          {state?.message && (
            <ToastBanner
              variant={state.ok ? "success" : "error"}
              message={state.message}
            />
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <Button type="submit" variant="danger" loading={isPending}>
              Submit Report
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
          </div>
          </form>
        )}
      </AutoHeight>
    </section>
  );
}
