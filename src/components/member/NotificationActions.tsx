"use client";

import * as React from "react";
import { Check, CheckCheck } from "@/components/icons";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/member/notifications/actions";
import { Button } from "@/components/ui/Button";

export function MarkNotificationReadButton({
  notificationId,
}: {
  notificationId: string;
}) {
  const [isPending, startTransition] = React.useTransition();
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleMarkRead = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await markNotificationReadAction(notificationId);
      if (!res.ok) {
        setErrorMsg(res.message || "Failed to mark as read.");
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
        onClick={handleMarkRead}
        className="w-full sm:w-auto"
      >
        <Check className="size-4 shrink-0" aria-hidden="true" />
        <span>Mark as Read</span>
      </Button>
      {errorMsg && (
        <p role="alert" className="text-xs text-[#b42318]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

export function MarkAllNotificationsReadButton({
  disabled,
}: {
  disabled: boolean;
}) {
  const [isPending, startTransition] = React.useTransition();
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleMarkAll = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (!res.ok) {
        setErrorMsg(res.message || "Failed to mark all as read.");
      }
    });
  };

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={disabled}
        loading={isPending}
        onClick={handleMarkAll}
        className="w-full sm:w-auto"
      >
        <CheckCheck className="size-4 shrink-0" aria-hidden="true" />
        <span>Mark All as Read</span>
      </Button>
      {errorMsg && (
        <p role="alert" className="text-xs text-[#b42318]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
