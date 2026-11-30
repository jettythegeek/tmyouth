"use client";

import * as React from "react";
import Link from "next/link";
import { Reveal } from "@/components/animate-ui";
import { CheckCircle2, Lock, Ticket, XCircle } from "@/components/icons";
import {
  cancelRsvpAction,
  rsvpToEventAction,
  type EventRsvpActionState,
} from "@/app/events/actions";
import {
  Badge,
  Button,
  buttonStyles,
  FormField,
  Input,
  ToastBanner,
} from "@/components/ui";

export interface EventRsvpPanelProps {
  eventId: string;
  slug: string;
  visibility: string;
  status: string;
  rsvpDeadlinePassed: boolean;
  isFull: boolean;
  isLoggedIn: boolean;
  isVerifiedMember: boolean;
  initialRegistered: boolean;
}

export function EventRsvpPanel({
  eventId,
  slug,
  visibility,
  status,
  rsvpDeadlinePassed,
  isFull,
  isLoggedIn,
  isVerifiedMember,
  initialRegistered,
}: EventRsvpPanelProps) {
  const [registered, setRegistered] = React.useState(initialRegistered);
  const [guestName, setGuestName] = React.useState("");
  const [guestEmail, setGuestEmail] = React.useState("");
  const [guestPhone, setGuestPhone] = React.useState("");
  const [cancelFeedback, setCancelFeedback] = React.useState<EventRsvpActionState | null>(
    null,
  );
  const [isCancelPending, startCancelTransition] = React.useTransition();

  const [rsvpState, rsvpFormAction, isRsvpPending] = React.useActionState<
    EventRsvpActionState | null,
    FormData
  >(async (prevState, formData) => {
    const res = await rsvpToEventAction(prevState, formData);
    if (res.ok && res.registered) {
      setRegistered(true);
      setCancelFeedback(null);
      setGuestName("");
      setGuestEmail("");
      setGuestPhone("");
    }
    return res;
  }, null);

  const handleCancel = () => {
    setCancelFeedback(null);
    startCancelTransition(async () => {
      const res = await cancelRsvpAction(eventId, slug);
      setCancelFeedback(res);
      if (res.ok && res.registered === false) {
        setRegistered(false);
      }
    });
  };

  if (status !== "published") {
    return (
      <ToastBanner
        variant="info"
        title={status === "completed" ? "Event Completed" : "Event Unavailable"}
        message={
          status === "completed"
            ? "This event has already taken place and is no longer accepting RSVPs."
            : "Registrations are currently closed for this event."
        }
      />
    );
  }

  if (registered) {
    return (
      <Reveal inView={false} offset={10} zoom>
        <div className="space-y-4 rounded-2xl border border-[#b7dfc2] bg-[#e8f5ec] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#14532d]">
              <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
              <p className="font-display text-base font-bold">You are registered</p>
            </div>
            <Badge variant="success">Confirmed RSVP</Badge>
          </div>

          <p className="text-sm text-[#14532d]/90 leading-relaxed">
            {rsvpState?.message ||
              "Your spot is reserved. If you can no longer attend, please cancel your RSVP so another community member can take the spot."}
          </p>

          {isLoggedIn && (
            <Button
              type="button"
              variant="outline"
              loading={isCancelPending}
              onClick={handleCancel}
              className="w-full border-[#14532d]/30 bg-surface text-[#991b1b] hover:bg-[#fef2f2] sm:w-auto"
            >
              <XCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>Cancel RSVP</span>
            </Button>
          )}

          {cancelFeedback && !cancelFeedback.ok && (
            <ToastBanner variant="error" message={cancelFeedback.message} />
          )}
        </div>
      </Reveal>
    );
  }

  if (rsvpDeadlinePassed) {
    return (
      <ToastBanner
        variant="warning"
        title="RSVP Deadline Passed"
        message="The registration deadline for this event has passed."
      />
    );
  }

  if (isFull) {
    return (
      <ToastBanner
        variant="warning"
        title="Event at Full Capacity"
        message="All available spots for this event have been filled."
      />
    );
  }

  if (visibility === "members_only" && (!isLoggedIn || !isVerifiedMember)) {
    return (
      <div className="space-y-3 rounded-2xl border border-border bg-soft/50 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-forest">
          <Lock className="size-5 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-base font-semibold text-ink">
            Verified Members Only
          </h3>
        </div>
        <p className="text-sm text-muted leading-relaxed">
          {!isLoggedIn
            ? "Sign in with a verified TPYA membership account to RSVP for this event."
            : "Your account is not yet verified. Complete your resident membership application to RSVP for members-only events."}
        </p>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          {!isLoggedIn ? (
            <>
              <Link
                href={`/login?next=${encodeURIComponent(`/events/${slug}`)}`}
                className={buttonStyles({ variant: "primary", className: "w-full sm:w-auto" })}
              >
                Sign In to RSVP
              </Link>
              <Link
                href="/join"
                className={buttonStyles({ variant: "outline", className: "w-full sm:w-auto" })}
              >
                Join TPYA
              </Link>
            </>
          ) : (
            <Link
              href="/join"
              className={buttonStyles({ variant: "primary", className: "w-full sm:w-auto" })}
            >
              Complete Membership Application
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (isLoggedIn) {
    return (
      <form action={rsvpFormAction} className="space-y-3">
        <input type="hidden" name="event_id" value={eventId} />
        <input type="hidden" name="slug" value={slug} />

        {cancelFeedback?.ok && (
          <ToastBanner variant="info" message={cancelFeedback.message} />
        )}

        {rsvpState && !rsvpState.ok && (
          <ToastBanner variant="error" message={rsvpState.message} />
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={isRsvpPending}
        >
          <Ticket className="size-4 shrink-0" aria-hidden="true" />
          <span>Confirm RSVP</span>
        </Button>
      </form>
    );
  }

  return (
    <form
      action={rsvpFormAction}
      aria-labelledby="guest-rsvp-heading"
      className="space-y-4 rounded-2xl border border-border bg-canvas/70 p-4 sm:p-5"
    >
      <div className="space-y-1">
        <h3
          id="guest-rsvp-heading"
          className="font-display text-base font-semibold text-ink"
        >
          Guest RSVP
        </h3>
        <p className="text-xs sm:text-sm text-muted">
          Reserve your seat as a community guest, or{" "}
          <Link
            href={`/login?next=${encodeURIComponent(`/events/${slug}`)}`}
            className="font-semibold text-forest underline"
          >
            sign in
          </Link>{" "}
          to RSVP with your member account.
        </p>
      </div>

      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="slug" value={slug} />

      <FormField
        id="rsvp-guest-name"
        label="Full name"
        error={rsvpState?.fieldErrors?.guest_name}
        required
      >
        <Input
          id="rsvp-guest-name"
          name="guest_name"
          type="text"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          placeholder="e.g. Chinedu Okafor"
          hasError={Boolean(rsvpState?.fieldErrors?.guest_name)}
        />
      </FormField>

      <FormField
        id="rsvp-guest-email"
        label="Email address"
        error={rsvpState?.fieldErrors?.guest_email}
        required
      >
        <Input
          id="rsvp-guest-email"
          name="guest_email"
          type="email"
          required
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={guestEmail}
          onChange={(e) => setGuestEmail(e.target.value)}
          placeholder="you@example.com"
          hasError={Boolean(rsvpState?.fieldErrors?.guest_email)}
        />
      </FormField>

      <FormField
        id="rsvp-guest-phone"
        label="Phone number (optional)"
        hint="Used only for urgent event updates such as venue or time confirmation."
        error={rsvpState?.fieldErrors?.guest_phone}
      >
        <Input
          id="rsvp-guest-phone"
          name="guest_phone"
          type="tel"
          autoComplete="tel"
          maxLength={24}
          value={guestPhone}
          onChange={(e) => setGuestPhone(e.target.value)}
          placeholder="080..."
          hasError={Boolean(rsvpState?.fieldErrors?.guest_phone)}
        />
      </FormField>

      {rsvpState && !rsvpState.ok && (
        <ToastBanner variant="error" message={rsvpState.message} />
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isRsvpPending}
      >
        <Ticket className="size-4 shrink-0" aria-hidden="true" />
        <span>Complete Guest RSVP</span>
      </Button>
    </form>
  );
}
