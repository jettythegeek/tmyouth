import Link from "next/link";
import { HeartHandshake, Lock } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import type { Database } from "@/types/database";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import {
  WelfareFollowUpForm,
  WelfareRequestForm,
} from "@/components/member/WelfareCaseForms";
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

export default async function MemberWelfarePage() {
  const ctx = await requireAuth("/member/welfare");

  if (!isFeatureEnabled(ctx.featureFlags, "welfare_cases")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Welfare Support"
          description="Confidential youth welfare requests and officer support tracking."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Welfare Support" },
          ]}
        />
        <FeatureGateNotice
          title="Welfare Support Module Is Currently Paused"
          description="TPYA leadership has temporarily paused the Welfare Cases module in Settings."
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
  const { data: myCases } = await supabase
    .from("welfare_cases")
    .select("*")
    .eq("reporter_id", ctx.user.id)
    .order("created_at", { ascending: false });

  type WelfareCaseNoteRow =
    Database["public"]["Tables"]["welfare_case_notes"]["Row"];
  const caseIds = (myCases ?? []).map((c) => c.id);
  let publicNotes: WelfareCaseNoteRow[] = [];
  if (caseIds.length > 0) {
    const { data } = await supabase
      .from("welfare_case_notes")
      .select("*")
      .in("case_id", caseIds)
      .eq("is_private_officer_note", false)
      .order("created_at", { ascending: true });
    publicNotes = data ?? [];
  }

  const notesByCase = new Map<string, WelfareCaseNoteRow[]>();
  for (const n of publicNotes) {
    const list = notesByCase.get(n.case_id) ?? [];
    list.push(n);
    notesByCase.set(n.case_id, list);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="Welfare Support"
        description="Submit a confidential welfare assistance request to designated TPYA Welfare Officers."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Welfare Support" },
        ]}
      />

      <ToastBanner
        variant="info"
        title="Strict Confidentiality"
        message="Welfare cases are restricted exclusively to designated Welfare Officers (even general admins cannot access private welfare details)."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-start gap-2">
            <Lock className="mt-0.5 size-5 shrink-0 text-forest" aria-hidden="true" />
            <span>Request Confidential Welfare Support</span>
          </CardTitle>
          <CardDescription>
            Describe your request clearly; a tracking reference will be generated immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WelfareRequestForm />
        </CardContent>
      </Card>

      <section aria-labelledby="my-welfare-cases-heading" className="space-y-4">
        <h2
          id="my-welfare-cases-heading"
          className="font-display text-xl font-bold text-ink"
        >
          My Welfare Cases ({myCases?.length ?? 0})
        </h2>

        {!myCases || myCases.length === 0 ? (
          <EmptyState
            icon={<HeartHandshake className="size-6" />}
            title="No welfare requests submitted"
            description="Any confidential welfare support requests you submit will appear here."
          />
        ) : (
          <div className="space-y-4">
            {myCases.map((wc) => {
              const notes = notesByCase.get(wc.id) ?? [];
              return (
                <Card key={wc.id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral" className="font-mono">
                          {wc.reference_number}
                        </Badge>
                        <Badge
                          variant={
                            wc.urgency === "urgent" || wc.urgency === "high"
                              ? "danger"
                              : "neutral"
                          }
                        >
                          Urgency: {wc.urgency}
                        </Badge>
                      </div>
                      <StatusBadge status={wc.status} />
                    </div>
                    <CardTitle className="break-words pt-1">{wc.subject}</CardTitle>
                    <CardDescription>
                      Submitted {formatDateTime(wc.created_at)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="break-words whitespace-pre-line rounded-xl border border-border bg-canvas p-3.5 text-sm text-ink leading-relaxed">
                      {wc.summary}
                    </p>

                    {notes.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Case Updates &amp; Officer Notes
                        </p>
                        <ul className="space-y-2">
                          {notes.map((n) => (
                            <li
                              key={n.id}
                              className={[
                                "rounded-xl border p-3 text-sm",
                                n.author_id === ctx.user.id
                                  ? "border-border bg-surface"
                                  : "border-forest/30 bg-soft/70",
                              ].join(" ")}
                            >
                              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                                <Badge
                                  variant={
                                    n.author_id === ctx.user.id
                                      ? "neutral"
                                      : "forest"
                                  }
                                >
                                  {n.author_id === ctx.user.id
                                    ? "You"
                                    : "Welfare Officer"}
                                </Badge>
                                <span className="text-xs text-muted">
                                  {formatDateTime(n.created_at)}
                                </span>
                              </div>
                              <p className="break-words whitespace-pre-line text-ink leading-relaxed">
                                {n.note}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {wc.status !== "closed" && wc.status !== "resolved" && (
                      <WelfareFollowUpForm caseId={wc.id} />
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
