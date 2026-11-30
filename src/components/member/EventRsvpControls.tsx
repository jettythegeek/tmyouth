"use client";

import * as React from "react";
import { CalendarCheck, XCircle } from "@/components/icons";
import {
  cancelRsvpAction,
  rsvpToEventAction,
} from "@/app/member/events/actions";
import { Button } from "@/components/ui/Button";
import { ToastBanner } from "@/components/ui/ToastBanner";

export function RsvpButton({
  eventId,
  alreadyRegistered,
  disabledReason,
}: {
  eventId: string;
  alreadyRegistered: boolean;
  disabledReason?: string | null;
}) {
  const [isPending, startTransition] = React.useTransition();
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  if (alreadyRegistered) {
    return (
      <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-soft px-3 py-1.5 text-xs font-semibold text-forest-dark">
        <CalendarCheck className="size-4 shrink-0" aria-hidden="true" />
        <span>Registered</span>
      </span>
    );
  }

  if (disabledReason) {
    return (
      <span className="inline-flex min-h-10 items-center rounded-xl border border-border bg-canvas px-3 py-1.5 text-xs font-medium text-muted">
        {disabledReason}
      </span>
    );
  }

  const handleRsvp = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await rsvpToEventAction(eventId);
      setFeedback({
        variant: res.ok ? "success" : "error",
        message: res.message,
      });
    });
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        size="sm"
        loading={isPending}
        onClick={handleRsvp}
        className="w-full sm:w-auto"
      >
        <CalendarCheck className="size-4 shrink-0" aria-hidden="true" />
        <span>One-Tap RSVP</span>
      </Button>
      {feedback && (
        <ToastBanner variant={feedback.variant} message={feedback.message} />
      )}
    </div>
  );
}

export function CancelRsvpButton({
  registrationId,
}: {
  registrationId: string;
}) {
  const [isPending, startTransition] = React.useTransition();
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleCancel = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await cancelRsvpAction(registrationId);
      if (!res.ok) {
        setErrorMsg(res.message);
      }
    });
  };

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        loading={isPending}
        onClick={handleCancel}
        className="w-full sm:w-auto"
      >
        <XCircle className="size-4 shrink-0" aria-hidden="true" />
        <span>Cancel RSVP</span>
      </Button>
      {errorMsg && (
        <p role="alert" className="text-xs text-[#b42318]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
