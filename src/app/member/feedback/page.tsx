import { MessageSquare } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ENQUIRY_CATEGORY_LABELS, formatDateTime } from "@/lib/format";
import type { Database } from "@/types/database";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import {
  FeedbackForm,
  FeedbackReplyForm,
} from "@/components/member/FeedbackForm";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
} from "@/components/ui";

export default async function MemberFeedbackPage() {
  const ctx = await requireAuth("/member/feedback");
  const supabase = await createClient();

  const { data: myEnquiries } = await supabase
    .from("enquiries")
    .select("*")
    .eq("user_id", ctx.user.id)
    .order("created_at", { ascending: false });

  type EnquiryMessageRow =
    Database["public"]["Tables"]["enquiry_messages"]["Row"];
  const enquiryIds = (myEnquiries ?? []).map((e) => e.id);
  let messages: EnquiryMessageRow[] = [];
  if (enquiryIds.length > 0) {
    const { data } = await supabase
      .from("enquiry_messages")
      .select("*")
      .in("enquiry_id", enquiryIds)
      .order("created_at", { ascending: true });
    messages = data ?? [];
  }

  const messagesByEnquiry = new Map<string, EnquiryMessageRow[]>();
  for (const msg of messages) {
    const list = messagesByEnquiry.get(msg.enquiry_id) ?? [];
    list.push(msg);
    messagesByEnquiry.set(msg.enquiry_id, list);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="Feedback & Support"
        description="Submit suggestions, complaints, or support requests to TPYA leadership and track staff responses."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Feedback & Support" },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Submit New Feedback or Support Request</CardTitle>
          <CardDescription>
            Welfare and complaint submissions are automatically marked sensitive and restricted to authorized officers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FeedbackForm
            defaultName={ctx.profile?.full_name || ""}
            defaultContact={
              ctx.user.email && !ctx.user.email.endsWith("@users.tpya.internal")
                ? ctx.user.email
                : ""
            }
          />
        </CardContent>
      </Card>

      <section aria-labelledby="my-submissions-heading" className="space-y-4">
        <h2
          id="my-submissions-heading"
          className="font-display text-xl font-bold text-ink"
        >
          My Submissions ({myEnquiries?.length ?? 0})
        </h2>

        {!myEnquiries || myEnquiries.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="size-6" />}
            title="No submissions yet"
            description="Your enquiries, suggestions, and staff reply threads will appear here."
          />
        ) : (
          <div className="space-y-4">
            {myEnquiries.map((item) => {
              const thread = messagesByEnquiry.get(item.id) ?? [];
              return (
                <Card key={item.id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral" className="font-mono">
                          {item.reference_number}
                        </Badge>
                        <Badge variant="neutral">
                          {ENQUIRY_CATEGORY_LABELS[item.category] ?? item.category}
                        </Badge>
                        {item.is_sensitive && (
                          <Badge variant="gold">Restricted</Badge>
                        )}
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                    <CardTitle className="break-words pt-1">{item.subject}</CardTitle>
                    <CardDescription>
                      Submitted {formatDateTime(item.created_at)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="break-words whitespace-pre-line rounded-xl border border-border bg-canvas p-3.5 text-sm text-ink leading-relaxed">
                      {item.message}
                    </p>

                    {thread.length > 0 && (
                      <div className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Conversation Thread
                        </p>
                        <ul className="space-y-2">
                          {thread.map((msg) => (
                            <li
                              key={msg.id}
                              className={[
                                "rounded-xl border p-3 text-sm",
                                msg.is_staff_reply
                                  ? "border-forest/30 bg-soft/70"
                                  : "border-border bg-surface",
                              ].join(" ")}
                            >
                              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                                <Badge
                                  variant={msg.is_staff_reply ? "forest" : "neutral"}
                                >
                                  {msg.is_staff_reply ? "TPYA Officer" : "You"}
                                </Badge>
                                <span className="text-xs text-muted">
                                  {formatDateTime(msg.created_at)}
                                </span>
                              </div>
                              <p className="break-words whitespace-pre-line text-ink leading-relaxed">
                                {msg.body}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {item.status !== "closed" && item.status !== "resolved" && (
                      <FeedbackReplyForm enquiryId={item.id} />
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
