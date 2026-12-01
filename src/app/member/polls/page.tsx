import Link from "next/link";
import { Vote } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import type { Database } from "@/types/database";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { RevealGroup } from "@/components/animate-ui";
import { PollVoteForm } from "@/components/member/PollVoteForm";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  StatusBadge,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";

function getCurrentTimeMs(): number {
  return Date.now();
}

export default async function MemberPollsPage() {
  const ctx = await requireAuth("/member/polls");

  if (!isFeatureEnabled(ctx.featureFlags, "polls")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Community Polls"
          description="Non-binding consultative polls for gathering Trademore youth feedback."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Community Polls" },
          ]}
        />
        <FeatureGateNotice
          title="Community Polls Module Is Currently Paused"
          description="TPYA leadership has temporarily paused the Community Polls module in Settings."
          phaseLabel="Governance Module"
          statusLabel="Paused by Admin"
          action={
            <Link
              href="/member/dashboard"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Return to Dashboard
            </Link>
          }
        />
      </div>
    );
  }

  const supabase = await createClient();
  const { data: polls } = await supabase
    .from("polls")
    .select("*")
    .in("status", ["open", "closed"])
    .order("created_at", { ascending: false });

  type PollOptionRow = Database["public"]["Tables"]["poll_options"]["Row"];
  type PollVoteRow = Pick<
    Database["public"]["Tables"]["poll_votes"]["Row"],
    "poll_id" | "option_id" | "user_id"
  >;

  const pollIds = (polls ?? []).map((p) => p.id);
  let options: PollOptionRow[] = [];
  let visibleVotes: PollVoteRow[] = [];

  if (pollIds.length > 0) {
    const [optRes, voteRes] = await Promise.all([
      supabase
        .from("poll_options")
        .select("*")
        .in("poll_id", pollIds)
        .order("sort_order", { ascending: true }),
      supabase
        .from("poll_votes")
        .select("poll_id, option_id, user_id")
        .in("poll_id", pollIds),
    ]);
    options = optRes.data ?? [];
    visibleVotes = voteRes.data ?? [];
  }

  const optionsByPoll = new Map<string, PollOptionRow[]>();
  for (const opt of options) {
    const list = optionsByPoll.get(opt.poll_id) ?? [];
    list.push(opt);
    optionsByPoll.set(opt.poll_id, list);
  }

  const myVoteByPoll = new Map<string, string>();
  const voteCountsByOption = new Map<string, number>();
  const totalVotesByPoll = new Map<string, number>();

  for (const vote of visibleVotes) {
    if (vote.user_id === ctx.user.id) {
      myVoteByPoll.set(vote.poll_id, vote.option_id);
    }
    voteCountsByOption.set(
      vote.option_id,
      (voteCountsByOption.get(vote.option_id) ?? 0) + 1,
    );
    totalVotesByPoll.set(
      vote.poll_id,
      (totalVotesByPoll.get(vote.poll_id) ?? 0) + 1,
    );
  }

  const showAggregateCounts = ctx.permissions.includes("polls.manage");
  const now = getCurrentTimeMs();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="Community Polls"
        description="Participate in non-binding consultative polls on estate youth programmes and priorities."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Community Polls" },
        ]}
      />

      <ToastBanner
        variant="warning"
        title="Consultative Polls Only — Binding Elections Excluded"
        message="These polls gather community sentiment and programme preferences. Binding TPYA executive elections are governed exclusively by the Constitution and electoral committee rules outside this poll tool."
      />

      {!polls || polls.length === 0 ? (
        <EmptyState
          icon={<Vote className="size-6" />}
          title="No active or recent polls"
          description="Consultative community polls opened by TPYA officers will appear here."
        />
      ) : (
        <div className="space-y-4">
          <RevealGroup holdDelay={55}>
            {polls.map((poll) => {
            const pollOptions = (optionsByPoll.get(poll.id) ?? []).map((opt) => ({
              id: opt.id,
              label: opt.label,
              voteCount: voteCountsByOption.get(opt.id) ?? 0,
            }));
            const opensOk =
              !poll.opens_at || new Date(poll.opens_at).getTime() <= now;
            const closesOk =
              !poll.closes_at || new Date(poll.closes_at).getTime() > now;
            const eligibleOk =
              poll.eligible_scope === "all_authenticated" || ctx.isVerifiedMember;

            const canVote =
              poll.status === "open" && opensOk && closesOk && eligibleOk;

            let disabledReason: string | null = null;
            if (poll.status !== "open") {
              disabledReason = "This poll is closed.";
            } else if (!opensOk) {
              disabledReason = `Voting opens ${formatDateTime(poll.opens_at)}.`;
            } else if (!closesOk) {
              disabledReason = "The voting window for this poll has closed.";
            } else if (!eligibleOk) {
              disabledReason = "Verified TPYA membership is required to vote in this poll.";
            }

            return (
              <Card key={poll.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="gold">Consultative Poll</Badge>
                      <Badge variant="neutral">
                        {poll.eligible_scope === "all_authenticated"
                          ? "All Signed-In Users"
                          : "Verified Members"}
                      </Badge>
                    </div>
                    <StatusBadge status={poll.status} />
                  </div>
                  <CardTitle className="break-words pt-1">{poll.title}</CardTitle>
                  <CardDescription>
                    {poll.closes_at
                      ? `Closes ${formatDateTime(poll.closes_at)}`
                      : "Open consultative poll"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {poll.description && (
                    <p className="break-words text-sm text-ink/90 leading-relaxed">
                      {poll.description}
                    </p>
                  )}

                  <PollVoteForm
                    pollId={poll.id}
                    options={pollOptions}
                    userVotedOptionId={myVoteByPoll.get(poll.id) ?? null}
                    canVote={canVote}
                    disabledReason={disabledReason}
                    showAggregateCounts={showAggregateCounts}
                    totalVisibleVotes={totalVotesByPoll.get(poll.id) ?? 0}
                  />
                </CardContent>
              </Card>
            );
          })}
          </RevealGroup>
        </div>
      )}
    </div>
  );
}
