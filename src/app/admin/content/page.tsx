import Link from "next/link";
import { ExternalLink, FileText } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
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
  createCmsPageAction,
  deleteCmsPageAction,
  transitionCmsPageAction,
  updateCmsPageAction,
} from "./actions";

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "cms.manage")) {
    return (
      <AccessDeniedPanel
        requiredPermission="cms.manage"
        description="Creating, reviewing, and publishing CMS pages requires the cms.manage permission."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const { data: pages, error } = await supabase
    .from("pages")
    .select("*")
    .order("updated_at", { ascending: false });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="CMS Pages & Editorial Workflow"
        description="Manage static institutional pages through the Draft → Pending Review → Published → Archived lifecycle."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "CMS Pages" },
        ]}
        badges={<Badge variant="neutral">{pages?.length ?? 0} CMS pages</Badge>}
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <Card>
        <CardHeader>
          <CardTitle>Create CMS Page</CardTitle>
          <CardDescription>
            Provide either plain body text or a JSON array of structured sections.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={createCmsPageAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField id="cms-title" label="Page Title" required>
              <Input name="title" required placeholder="e.g. Community Guidelines" />
            </FormField>
            <FormField id="cms-slug" label="URL Slug (Optional)">
              <Input name="slug" placeholder="auto-generated-if-blank" />
            </FormField>
            <FormField id="cms-summary" label="Summary" className="sm:col-span-2">
              <Input name="summary" placeholder="Short description of this page..." />
            </FormField>
            <FormField
              id="cms-body"
              label="Page Content (Markdown/Plain Text or JSON Sections)"
              className="sm:col-span-2"
            >
              <Textarea
                name="body_text"
                rows={4}
                placeholder='Write content text or JSON e.g. [{"heading":"Overview","body":"..."}]'
              />
            </FormField>
            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Creating page..."
                className="w-full sm:w-auto"
              >
                Create Draft Page
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {!pages || pages.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-6" />}
          title="No CMS pages created yet"
          description="Create your first draft CMS page above."
        />
      ) : (
        <div className="space-y-4">
          {pages.map((page) => {
            const sectionsText = JSON.stringify(page.sections ?? [], null, 2);
            return (
              <Card key={page.id}>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="break-words">{page.title}</CardTitle>
                      <StatusBadge status={page.status} />
                    </div>
                    <CardDescription className="break-words">
                      URL: <code className="break-all">/p/{page.slug}</code> · Updated{" "}
                      {formatDateTime(page.updated_at)}
                    </CardDescription>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {page.status === "published" && (
                      <Link
                        href={`/p/${page.slug}`}
                        target="_blank"
                        className={buttonStyles({ variant: "outline", size: "sm" })}
                      >
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                        <span>View Live</span>
                      </Link>
                    )}
                    {page.status === "draft" && (
                      <form action={transitionCmsPageAction}>
                        <input type="hidden" name="id" value={page.id} />
                        <input type="hidden" name="next_status" value="pending_review" />
                        <ActionSubmitButton variant="secondary" size="sm">
                          Submit for Review
                        </ActionSubmitButton>
                      </form>
                    )}
                    {(page.status === "draft" ||
                      page.status === "pending_review" ||
                      page.status === "rejected") && (
                      <form action={transitionCmsPageAction}>
                        <input type="hidden" name="id" value={page.id} />
                        <input type="hidden" name="next_status" value="published" />
                        <ActionSubmitButton variant="primary" size="sm">
                          Publish
                        </ActionSubmitButton>
                      </form>
                    )}
                    {page.status !== "archived" && (
                      <form action={transitionCmsPageAction}>
                        <input type="hidden" name="id" value={page.id} />
                        <input type="hidden" name="next_status" value="archived" />
                        <ActionSubmitButton variant="outline" size="sm">
                          Archive
                        </ActionSubmitButton>
                      </form>
                    )}
                    <form action={deleteCmsPageAction}>
                      <input type="hidden" name="id" value={page.id} />
                      <ActionSubmitButton
                        variant="danger"
                        size="sm"
                        confirmMessage={`Permanently delete CMS page "${page.title}"?`}
                      >
                        Delete
                      </ActionSubmitButton>
                    </form>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {page.rejection_reason && (
                    <div className="rounded-xl border border-[#f5b8b8] bg-[#fef2f2] p-3 text-sm text-[#991b1b]">
                      <strong>Rejection Reason:</strong> {page.rejection_reason}
                    </div>
                  )}

                  <form
                    action={updateCmsPageAction}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas p-4 sm:grid-cols-2"
                  >
                    <input type="hidden" name="id" value={page.id} />
                    <FormField id={`title-${page.id}`} label="Title" required>
                      <Input name="title" defaultValue={page.title} required />
                    </FormField>
                    <FormField id={`slug-${page.id}`} label="Slug">
                      <Input name="slug" defaultValue={page.slug} />
                    </FormField>
                    <FormField
                      id={`summary-${page.id}`}
                      label="Summary"
                      className="sm:col-span-2"
                    >
                      <Input name="summary" defaultValue={page.summary ?? ""} />
                    </FormField>
                    <FormField
                      id={`sections-${page.id}`}
                      label="Sections (JSON or Text)"
                      className="sm:col-span-2"
                    >
                      <Textarea name="body_text" rows={4} defaultValue={sectionsText} />
                    </FormField>
                    <div className="sm:col-span-2">
                      <ActionSubmitButton
                        variant="secondary"
                        size="sm"
                        className="w-full sm:w-auto"
                      >
                        Save Edits
                      </ActionSubmitButton>
                    </div>
                  </form>

                  {page.status === "pending_review" && (
                    <form
                      action={transitionCmsPageAction}
                      className="flex flex-col gap-3 rounded-xl border border-[#f5b8b8] bg-[#fff5f5] p-3.5 sm:flex-row sm:items-end"
                    >
                      <input type="hidden" name="id" value={page.id} />
                      <input type="hidden" name="next_status" value="rejected" />
                      <FormField
                        id={`reject-page-${page.id}`}
                        label="Reject with Reason"
                        className="flex-1"
                        required
                      >
                        <Input
                          name="rejection_reason"
                          required
                          placeholder="Reason for returning to author..."
                        />
                      </FormField>
                      <ActionSubmitButton
                        variant="danger"
                        size="sm"
                        className="w-full shrink-0 sm:w-auto"
                      >
                        Reject Page
                      </ActionSubmitButton>
                    </form>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
