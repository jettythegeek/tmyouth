"use client";

import { useActionState } from "react";
import { AnimatedNumber, AnimatedProgressBar } from "@/components/animate-ui";
import { CheckCircle2, Vote } from "@/components/icons";
import { castPollVoteAction } from "@/app/member/polls/actions";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Badge, Button } from "@/components/ui";

export interface PollOptionItem {
  id: string;
  label: string;
  voteCount: number;
}

export function PollVoteForm({
  pollId,
  options,
  userVotedOptionId,
  canVote,
  disabledReason,
  showAggregateCounts,
  totalVisibleVotes,
}: {
  pollId: string;
  options: PollOptionItem[];
  userVotedOptionId: string | null;
  canVote: boolean;
  disabledReason?: string | null;
  showAggregateCounts: boolean;
  totalVisibleVotes: number;
}) {
  const [state, formAction, isPending] = useActionState(
    castPollVoteAction,
    INITIAL_ACTION_STATE,
  );

  const hasVoted = Boolean(userVotedOptionId);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="poll_id" value={pollId} />
      <ActionFeedback state={state} />

      <div className="space-y-2">
        {options.map((option) => {
          const isMyChoice = userVotedOptionId === option.id;
          const pct =
            showAggregateCounts && totalVisibleVotes > 0
              ? Math.round((option.voteCount / totalVisibleVotes) * 100)
              : 0;

          if (hasVoted || !canVote) {
            return (
              <div
                key={option.id}
                className={[
                  "rounded-xl border p-3 text-sm",
                  isMyChoice
                    ? "border-forest bg-soft/60 font-semibold text-forest-dark"
                    : "border-border bg-canvas text-ink",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="inline-flex min-w-0 flex-1 items-start gap-2">
                    {isMyChoice && (
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0 text-forest"
                        aria-hidden="true"
                      />
                    )}
                    <span className="min-w-0 break-words">{option.label}</span>
                  </span>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {isMyChoice && <Badge variant="forest">Your Vote</Badge>}
                    {showAggregateCounts && (
                      <span className="whitespace-nowrap text-xs font-semibold text-muted">
                        <AnimatedNumber value={option.voteCount} /> (
                        <AnimatedNumber value={pct} suffix="%" />)
                      </span>
                    )}
                  </div>
                </div>
                {showAggregateCounts && (
                  <AnimatedProgressBar
                    percentage={pct}
                    ariaLabel={`${option.label}: ${pct}%`}
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface"
                    barClassName="h-full w-full origin-left rounded-full bg-forest"
                  />
                )}
              </div>
            );
          }

          return (
            <label
              key={option.id}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-soft/50"
            >
              <input
                type="radio"
                name="option_id"
                value={option.id}
                required
                className="mt-0.5 size-4 shrink-0 accent-forest"
              />
              <span className="min-w-0 break-words">{option.label}</span>
            </label>
          );
        })}
      </div>

      {!hasVoted && canVote && (
        <Button type="submit" loading={isPending} className="w-full sm:w-auto">
          <Vote className="size-4 shrink-0" aria-hidden="true" />
          <span>Cast Consultative Vote</span>
        </Button>
      )}

      {!hasVoted && !canVote && disabledReason && (
        <p className="text-xs font-medium text-muted">{disabledReason}</p>
      )}
    </form>
  );
}
