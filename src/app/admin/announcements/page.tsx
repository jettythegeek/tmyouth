import Link from "next/link";
import { Megaphone, Search } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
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
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  createAnnouncementAction,
  deleteAnnouncementAction,
  transitionAnnouncementAction,
  updateAnnouncementAction,
} from "./actions";

const ANN_STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "pending_review", label: "Pending Review" },
  { key: "draft", label: "Drafts" },
  { key: "archived", label: "Archived" },
] as const;

export default async function AdminAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (
    !hasAnyPermission(ctx.permissions, [
      "announcements.create",
      "announcements.publish",
    ])
  ) {
    return (
      <AccessDeniedPanel
        requiredPermission="announcements.create or announcements.publish"
        description="Managing official announcements requires announcements.create or announcements.publish."
      />
    );
  }

  const canPublish = hasPermission(ctx.permissions, "announcements.publish");
  const activeStatus = getSearchParamValue(sp.status, "all");
  const q = getSearchParamValue(sp.q).trim();
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  let query = supabase
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });

  if (activeStatus !== "all") {
    query = query.eq("status", activeStatus);
  }
  if (q) {
    const safeQ = q.replaceAll(",", " ");
    query = query.or(`title.ilike.%${safeQ}%,excerpt.ilike.%${safeQ}%`);
  }

  const { data: items, error } = await query;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Announcements & Notices"
        description="Draft notices, submit for executive review, and publish verified updates to the public, members, or officers."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Announcements" },
        ]}
        badges={<Badge variant="neutral">{items?.length ?? 0} announcements</Badge>}
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <Card>
        <CardHeader>
          <CardTitle>Compose Announcement</CardTitle>
          <CardDescription>
            {canPublish
              ? "You can save as draft, submit for review, or publish directly."
              : "You can save drafts or submit notices for review by a publishing officer."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={createAnnouncementAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField
              id="ann-title"
              label="Headline"
              required
              className="sm:col-span-2"
            >
              <Input
                name="title"
                required
                placeholder="e.g. Monthly Estate Sanitation Schedule"
              />
            </FormField>

            <FormField id="ann-audience" label="Target Audience">
              <Select
                name="audience"
                defaultValue="public"
                options={[
                  { value: "public", label: "Public (Everyone)" },
                  { value: "members", label: "Verified Members Only" },
                  { value: "officers", label: "Officers Only" },
                ]}
              />
            </FormField>

            <FormField id="ann-priority" label="Priority">
              <Select
                name="priority"
                defaultValue="normal"
                options={[
                  { value: "normal", label: "Normal" },
                  { value: "important", label: "Important" },
                  { value: "urgent", label: "Urgent" },
                ]}
              />
            </FormField>

            <FormField
              id="ann-excerpt"
              label="Short Excerpt (Optional)"
              className="sm:col-span-2"
            >
              <Input
                name="excerpt"
                placeholder="One-line summary shown on feeds..."
              />
            </FormField>

            <FormField
              id="ann-body"
              label="Full Announcement Body"
              required
              className="sm:col-span-2"
            >
              <Textarea
                name="body"
                rows={4}
                required
                placeholder="Write clear, accurate information..."
              />
            </FormField>

            <FormField id="ann-status" label="Save Action">
              <Select
                name="initial_status"
                defaultValue={canPublish ? "published" : "pending_review"}
                options={[
                  { value: "draft", label: "Save as Draft" },
                  { value: "pending_review", label: "Submit for Review" },
                  ...(canPublish
                    ? [{ value: "published", label: "Publish Immediately" }]
                    : []),
                ]}
              />
            </FormField>

            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Saving announcement..."
                className="w-full sm:w-auto"
              >
                Save Announcement
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Announcement status filter"
          className="flex-wrap-balance flex gap-2"
        >
          {ANN_STATUS_TABS.map((tab) => (
            <Link
              key={tab.key}
              href={`/admin/announcements?status=${tab.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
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
          action="/admin/announcements"
          className="flex w-full gap-2 sm:w-auto"
        >
          {activeStatus !== "all" && (
            <input type="hidden" name="status" value={activeStatus} />
          )}
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search announcements..."
            aria-label="Search announcements"
            className="sm:w-56"
          />
          <Button type="submit" variant="outline" size="sm">
            <Search className="size-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </form>
      </div>

      {!items || items.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="size-6" />}
          title="No announcements yet"
          description="Compose your first announcement above."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="break-words">{item.title}</CardTitle>
                    <StatusBadge status={item.status} />
                    <Badge variant="neutral">{item.audience}</Badge>
                    {item.priority !== "normal" && (
                      <Badge
                        variant={item.priority === "urgent" ? "danger" : "gold"}
                      >
                        {item.priority}
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    Created {formatDateTime(item.created_at)}
                    {item.published_at
                      ? ` · Published ${formatDateTime(item.published_at)}`
                      : ""}
                  </CardDescription>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {item.status === "draft" && (
                    <form action={transitionAnnouncementAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="next_status" value="pending_review" />
                      <ActionSubmitButton variant="secondary" size="sm">
                        Submit for Review
                      </ActionSubmitButton>
                    </form>
                  )}

                  {canPublish &&
                    (item.status === "draft" ||
                      item.status === "pending_review" ||
                      item.status === "rejected") && (
                      <form action={transitionAnnouncementAction}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="next_status" value="published" />
                        <ActionSubmitButton variant="primary" size="sm">
                          Publish
                        </ActionSubmitButton>
                      </form>
                    )}

                  {canPublish && item.status !== "archived" && (
                    <form action={transitionAnnouncementAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="next_status" value="archived" />
                      <ActionSubmitButton variant="outline" size="sm">
                        Archive
                      </ActionSubmitButton>
                    </form>
                  )}

                  {canPublish && (
                    <form action={deleteAnnouncementAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <ActionSubmitButton
                        variant="danger"
                        size="sm"
                        confirmMessage={`Permanently delete announcement "${item.title}"?`}
                      >
                        Delete
                      </ActionSubmitButton>
                    </form>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {item.excerpt && (
                  <p className="text-sm font-medium text-muted break-words">
                    {item.excerpt}
                  </p>
                )}
                <p className="text-sm text-ink break-words whitespace-pre-line leading-relaxed">
                  {item.body}
                </p>

                {item.rejection_reason && (
                  <div className="rounded-xl border border-[#f5b8b8] bg-[#fef2f2] p-3 text-sm text-[#991b1b]">
                    <strong>Rejection Reason:</strong> {item.rejection_reason}
                  </div>
                )}

                <details className="rounded-xl border border-border bg-canvas p-3">
                  <summary className="cursor-pointer text-sm font-semibold text-[#1C4425]">
                    Edit Announcement Content
                  </summary>
                  <form
                    action={updateAnnouncementAction}
                    className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <input type="hidden" name="id" value={item.id} />
                    <FormField
                      id={`edit-ann-title-${item.id}`}
                      label="Headline"
                      required
                      className="sm:col-span-2"
                    >
                      <Input name="title" defaultValue={item.title} required />
                    </FormField>
                    <FormField
                      id={`edit-ann-aud-${item.id}`}
                      label="Audience"
                    >
                      <Select
                        name="audience"
                        defaultValue={item.audience}
                        options={[
                          { value: "public", label: "Public (Everyone)" },
                          { value: "members", label: "Verified Members Only" },
                          { value: "officers", label: "Officers Only" },
                        ]}
                      />
                    </FormField>
                    <FormField
                      id={`edit-ann-prio-${item.id}`}
                      label="Priority"
                    >
                      <Select
                        name="priority"
                        defaultValue={item.priority}
                        options={[
                          { value: "normal", label: "Normal" },
                          { value: "important", label: "Important" },
                          { value: "urgent", label: "Urgent" },
                        ]}
                      />
                    </FormField>
                    <FormField
                      id={`edit-ann-exc-${item.id}`}
                      label="Short Excerpt"
                      className="sm:col-span-2"
                    >
                      <Input
                        name="excerpt"
                        defaultValue={item.excerpt ?? ""}
                      />
                    </FormField>
                    <FormField
                      id={`edit-ann-body-${item.id}`}
                      label="Body"
                      required
                      className="sm:col-span-2"
                    >
                      <Textarea
                        name="body"
                        rows={4}
                        defaultValue={item.body}
                        required
                      />
                    </FormField>
                    <div className="sm:col-span-2">
                      <ActionSubmitButton
                        variant="secondary"
                        size="sm"
                        pendingLabel="Saving..."
                      >
                        Save Changes
                      </ActionSubmitButton>
                    </div>
                  </form>
                </details>

                {canPublish && item.status === "pending_review" && (
                  <form
                    action={transitionAnnouncementAction}
                    className="flex flex-col gap-3 rounded-xl border border-[#f5b8b8] bg-[#fff5f5] p-3.5 sm:flex-row sm:items-end"
                  >
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="next_status" value="rejected" />
                    <FormField
                      id={`reject-ann-${item.id}`}
                      label="Reject with Reason"
                      className="flex-1"
                      required
                    >
                      <Input
                        name="rejection_reason"
                        required
                        placeholder="Provide feedback for the author..."
                      />
                    </FormField>
                    <ActionSubmitButton
                      variant="danger"
                      size="sm"
                      className="w-full shrink-0 sm:w-auto"
                    >
                      Reject
                    </ActionSubmitButton>
                  </form>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
