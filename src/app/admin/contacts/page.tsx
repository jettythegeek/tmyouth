import Link from "next/link";
import { Lock, Mail, Search } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, requireAnyOfficer } from "@/lib/auth";
import { ENQUIRY_CATEGORY_LABELS, formatDateTime } from "@/lib/format";
import type { Database } from "@/types/database";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { replyEnquiryAction, updateEnquiryStatusAction } from "./actions";

const STATUS_TABS = [
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In Progress" },
  { key: "resolved", label: "Resolved" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
] as const;

export default async function AdminContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  const canGeneral = hasAnyPermission(ctx.permissions, [
    "enquiries.manage",
    "enquiries.manage_sensitive",
  ]);
  const canSensitive = hasAnyPermission(ctx.permissions, [
    "enquiries.manage_sensitive",
    "welfare.manage",
  ]);

  if (!canGeneral && !canSensitive) {
    return (
      <AccessDeniedPanel
        requiredPermission="enquiries.manage or enquiries.manage_sensitive"
        description="Viewing and responding to community enquiries requires enquiry management permissions."
      />
    );
  }

  const activeStatus = getSearchParamValue(sp.status, "open");
  const q = getSearchParamValue(sp.q).trim();
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  let query = supabase
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (!canSensitive) {
    query = query.eq("is_sensitive", false);
  }
  if (activeStatus !== "all") {
    query = query.eq("status", activeStatus);
  }
  if (q) {
    const safeQ = q.replaceAll(",", " ");
    query = query.or(
      `reference_number.ilike.%${safeQ}%,subject.ilike.%${safeQ}%,sender_name.ilike.%${safeQ}%,sender_contact.ilike.%${safeQ}%`,
    );
  }

  const { data: enquiries, error } = await query;
  const enquiryIds = (enquiries ?? []).map((e) => e.id);

  type EnquiryMessageRow =
    Database["public"]["Tables"]["enquiry_messages"]["Row"];

  const { data: messages } =
    enquiryIds.length > 0
      ? await supabase
          .from("enquiry_messages")
          .select("*")
          .in("enquiry_id", enquiryIds)
          .order("created_at", { ascending: true })
      : { data: [] as EnquiryMessageRow[] };

  const messagesByEnquiry = new Map<string, EnquiryMessageRow[]>();
  for (const m of messages ?? []) {
    const list = messagesByEnquiry.get(m.enquiry_id) ?? [];
    list.push(m);
    messagesByEnquiry.set(m.enquiry_id, list);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Enquiries & Feedback Inbox"
        description="Respond to community enquiries, track resolution progress, and keep sensitive welfare/complaint submissions strictly isolated."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Enquiries" },
        ]}
        badges={
          <>
            <Badge variant="neutral">{enquiries?.length ?? 0} enquiries</Badge>
            <Badge variant={canSensitive ? "gold" : "neutral"}>
              {canSensitive
                ? "Sensitive enquiries visible"
                : "Sensitive enquiries filtered out"}
            </Badge>
          </>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      {!canSensitive && (
        <ToastBanner
          variant="info"
          title="Confidentiality Filter Active"
          message="Welfare and complaint enquiries (is_sensitive = true) are hidden from this view and restricted exclusively to officers holding enquiries.manage_sensitive or welfare.manage."
        />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Enquiry status filter" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <Link
              key={tab.key}
              href={`/admin/contacts?status=${tab.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={buttonStyles({
                variant: activeStatus === tab.key ? "primary" : "outline",
                size: "sm",
              })}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <form
          method="GET"
          action="/admin/contacts"
          className="flex w-full gap-2 sm:w-auto"
        >
          <input type="hidden" name="status" value={activeStatus} />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search reference, subject, sender..."
            aria-label="Search enquiries"
            className="sm:w-64"
          />
          <Button type="submit" variant="outline" size="sm">
            <Search className="size-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </form>
      </div>

      {!enquiries || enquiries.length === 0 ? (
        <EmptyState
          icon={<Mail className="size-6" />}
          title="No enquiries in this queue"
          description="Incoming public and member enquiries matching your permissions will appear here."
        />
      ) : (
        <div className="space-y-4">
          {enquiries.map((enq) => {
            const thread = messagesByEnquiry.get(enq.id) ?? [];
            return (
              <Card key={enq.id}>
                <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="forest">{enq.reference_number}</Badge>
                      <StatusBadge status={enq.status} />
                      <Badge variant={enq.is_sensitive ? "warning" : "neutral"}>
                        {enq.is_sensitive && (
                          <Lock className="size-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {ENQUIRY_CATEGORY_LABELS[enq.category] ?? enq.category}
                        </span>
                      </Badge>
                    </div>
                    <CardTitle className="break-words text-lg">{enq.subject}</CardTitle>
                    <CardDescription className="break-words">
                      From {enq.sender_name} (
                      <span className="break-all">{enq.sender_contact}</span>) · Received{" "}
                      {formatDateTime(enq.created_at)}
                    </CardDescription>
                  </div>

                  <form
                    action={updateEnquiryStatusAction}
                    className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto md:shrink-0"
                  >
                    <input type="hidden" name="enquiry_id" value={enq.id} />
                    <Select
                      name="next_status"
                      aria-label={`Status for ${enq.reference_number}`}
                      defaultValue={enq.status}
                      className="sm:!w-36"
                      options={[
                        { value: "open", label: "Open" },
                        { value: "in_progress", label: "In Progress" },
                        { value: "resolved", label: "Resolved" },
                        { value: "closed", label: "Closed" },
                      ]}
                    />
                    <ActionSubmitButton
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto sm:shrink-0"
                    >
                      Update
                    </ActionSubmitButton>
                  </form>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="break-words rounded-xl border border-border bg-canvas p-4 text-sm text-ink whitespace-pre-line">
                    {enq.message}
                  </div>

                  {thread.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Conversation Thread ({thread.length})
                      </p>
                      <div className="space-y-2">
                        {thread.map((msg) => (
                          <div
                            key={msg.id}
                            className={[
                              "rounded-xl border p-3 text-sm",
                              msg.is_staff_reply
                                ? "border-[#b7dfc2] bg-[#f4fbf6]"
                                : "border-border bg-surface",
                            ].join(" ")}
                          >
                            <p className="text-xs font-semibold text-muted">
                              {msg.is_staff_reply ? "TPYA Officer Reply" : "Sender"} ·{" "}
                              {formatDateTime(msg.created_at)}
                            </p>
                            <p className="mt-1 break-words text-ink whitespace-pre-line">
                              {msg.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <form
                    action={replyEnquiryAction}
                    className="space-y-3 border-t border-border pt-3"
                  >
                    <input type="hidden" name="enquiry_id" value={enq.id} />
                    <FormField
                      id={`reply-${enq.id}`}
                      label="Post Staff Reply"
                      required
                    >
                      <Textarea
                        name="body"
                        rows={2}
                        required
                        placeholder="Write a clear, helpful response..."
                      />
                    </FormField>
                    <ActionSubmitButton
                      variant="primary"
                      size="sm"
                      className="w-full sm:w-auto"
                    >
                      Send Staff Reply
                    </ActionSubmitButton>
                  </form>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
