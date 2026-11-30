"use client";

import * as React from "react";
import Link from "next/link";
import { Highlight, HighlightItem } from "@/components/animate-ui";
import { Star } from "@/components/icons";
import {
  submitBusinessReviewAction,
  type MarketplaceActionState,
} from "@/app/marketplace/actions";
import { Button, buttonStyles, FormField, Textarea, ToastBanner } from "@/components/ui";

export interface BusinessReviewFormProps {
  businessId: string;
  slug: string;
  isLoggedIn: boolean;
  isOwner: boolean;
}

const RATINGS = [1, 2, 3, 4, 5] as const;

export function BusinessReviewForm({
  businessId,
  slug,
  isLoggedIn,
  isOwner,
}: BusinessReviewFormProps) {
  const [rating, setRating] = React.useState<number>(5);
  const [comment, setComment] = React.useState("");
  const [state, formAction, isPending] = React.useActionState<
    MarketplaceActionState | null,
    FormData
  >(async (prevState, formData) => {
    const res = await submitBusinessReviewAction(prevState, formData);
    if (res.ok) {
      setComment("");
      setRating(5);
    }
    return res;
  }, null);

  if (!isLoggedIn) {
    return (
      <ToastBanner
        variant="info"
        title="Sign in to leave a review"
        message="Only signed-in TPYA users can submit reviews, which are moderated before publication."
        action={
          <Link
            href={`/login?next=${encodeURIComponent(`/marketplace/${slug}`)}`}
            className={buttonStyles({ variant: "primary", size: "sm" })}
          >
            Sign in to Review
          </Link>
        }
      />
    );
  }

  if (isOwner) {
    return (
      <p className="rounded-xl border border-border bg-canvas px-4 py-3 text-sm text-muted">
        You are the owner of this business profile and cannot submit a review on your own
        listing.
      </p>
    );
  }

  return (
    <form
      action={formAction}
      aria-labelledby="leave-review-heading"
      className="space-y-4 rounded-2xl border border-border bg-canvas/70 p-4 sm:p-5"
    >
      <h3 id="leave-review-heading" className="font-display text-base font-semibold text-ink">
        Share Your Experience
      </h3>

      <input type="hidden" name="business_id" value={businessId} />
      <input type="hidden" name="slug" value={slug} />

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-ink">
          Rating <span className="text-[#b42318]" aria-hidden="true">*</span>
          <span className="sr-only"> (required)</span>
        </legend>
        <Highlight
          mode="parent"
          controlledItems
          value={String(rating)}
          className="rounded-xl bg-forest shadow-xs"
          containerClassName="flex flex-wrap gap-2"
        >
          {RATINGS.map((value) => {
            const selected = rating === value;
            return (
              <HighlightItem key={value} value={String(value)} asChild>
                <label
                  htmlFor={`review-rating-${value}`}
                  className={[
                    "relative z-1 inline-flex min-h-11 min-w-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors",
                    selected
                      ? "border-forest text-white"
                      : "border-border bg-surface text-ink hover:bg-soft",
                  ].join(" ")}
                >
                  <input
                    id={`review-rating-${value}`}
                    type="radio"
                    name="rating"
                    value={value}
                    checked={selected}
                    onChange={() => setRating(value)}
                    className="sr-only"
                  />
                  <Star
                    className={[
                      "size-4 shrink-0",
                      selected ? "fill-gold text-gold" : "text-muted",
                    ].join(" ")}
                    aria-hidden="true"
                  />
                  <span>{value}</span>
                  <span className="sr-only">
                    {value === 1 ? "star" : "stars"}
                  </span>
                </label>
              </HighlightItem>
            );
          })}
        </Highlight>
        {state?.fieldErrors?.rating && (
          <p role="alert" className="text-sm font-medium text-[#b42318]">
            {state.fieldErrors.rating}
          </p>
        )}
      </fieldset>

      <FormField
        id="review-comment"
        label="Your review"
        hint="At least 8 characters. Reviews are moderated before appearing publicly."
        error={state?.fieldErrors?.comment}
        required
      >
        <Textarea
          id="review-comment"
          name="comment"
          required
          minLength={8}
          maxLength={1000}
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Describe communication, timeliness, or service quality..."
          hasError={Boolean(state?.fieldErrors?.comment)}
        />
      </FormField>

      {state?.message && (
        <ToastBanner
          variant={state.ok ? "success" : "error"}
          message={state.message}
        />
      )}

      <Button
        type="submit"
        variant="primary"
        loading={isPending}
        className="w-full sm:w-auto"
      >
        Submit Review for Moderation
      </Button>
    </form>
  );
}
