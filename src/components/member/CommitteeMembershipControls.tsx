"use client";

import * as React from "react";
import { UserMinus, UserPlus } from "@/components/icons";
import {
  requestCommitteeJoinAction,
  withdrawCommitteeMembershipAction,
} from "@/app/member/committees/actions";
import { Button } from "@/components/ui/Button";
import { ToastBanner } from "@/components/ui/ToastBanner";

export function CommitteeMembershipControls({
  committeeId,
  membership,
}: {
  committeeId: string;
  membership: { id: string; status: string; role_in_committee: string } | null;
}) {
  const [isPending, startTransition] = React.useTransition();
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const handleJoin = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await requestCommitteeJoinAction(committeeId);
      setFeedback({
        variant: res.ok ? "success" : "error",
        message: res.message,
      });
    });
  };

  const handleWithdraw = () => {
    if (!membership) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await withdrawCommitteeMembershipAction(membership.id);
      setFeedback({
        variant: res.ok ? "success" : "error",
        message: res.message,
      });
    });
  };

  return (
    <div className="space-y-2">
      {membership ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={isPending}
          onClick={handleWithdraw}
          className="w-full sm:w-auto"
        >
          <UserMinus className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {membership.status === "pending"
              ? "Withdraw Request"
              : "Leave Committee"}
          </span>
        </Button>
      ) : (
        <Button
          type="button"
          variant="primary"
          size="sm"
          loading={isPending}
          onClick={handleJoin}
          className="w-full sm:w-auto"
        >
          <UserPlus className="size-4 shrink-0" aria-hidden="true" />
          <span>Request to Join</span>
        </Button>
      )}
      {feedback && (
        <ToastBanner variant={feedback.variant} message={feedback.message} />
      )}
    </div>
  );
}
