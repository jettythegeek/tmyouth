import { FileText } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  addDocumentVersionAction,
  approveDocumentAction,
  createDocumentAction,
  deleteDocumentAction,
} from "./actions";

export default async function AdminDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (
    !hasAnyPermission(ctx.permissions, ["documents.manage", "documents.approve"])
  ) {
    return (
      <AccessDeniedPanel
        requiredPermission="documents.manage or documents.approve"
        description="Managing or approving governance documents requires documents permissions."
      />
    );
  }

  if (!isFeatureEnabled(ctx.featureFlags, "documents")) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Governance Document Repository"
          description="Versioned minutes, agendas, policies, resolutions, and handover reports."
          breadcrumbs={[
            { label: "Admin", href: "/admin/overview" },
            { label: "Documents" },
          ]}
        />
        <FeatureGateNotice
          title="Governance Documents Module is Disabled"
          description="The documents feature flag is currently false. Enable it in Governance Settings when TPYA is ready to archive and publish official minutes and resolutions."
          phaseLabel="Phase 2 Module"
          statusLabel="Flag Disabled (documents = false)"
        />
      </div>
    );
  }

  const canApprove = hasPermission(ctx.permissions, "documents.approve");
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [{ data: docs, error }, { data: versions }] = await Promise.all([
    supabase
      .from("documents")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("document_versions")
      .select("*")
      .order("version_number", { ascending: false }),
  ]);

  const versionsByDoc = new Map<string, NonNullable<typeof versions>>();
  for (const v of versions ?? []) {
    const list = versionsByDoc.get(v.document_id) ?? [];
    list.push(v);
    versionsByDoc.set(v.document_id, list);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Governance Document Repository"
        description="Upload versioned agendas, meeting minutes, executive reports, and resolutions with approval tracking."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Documents" },
        ]}
        badges={<Badge variant="neutral">{docs?.length ?? 0} documents</Badge>}
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <Card>
        <CardHeader>
          <CardTitle>Create Governance Document</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={createDocumentAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField
              id="doc-title"
              label="Document Title"
              required
              className="sm:col-span-2"
            >
              <Input name="title" required placeholder="e.g. Q3 General Assembly Minutes" />
            </FormField>
            <FormField id="doc-type" label="Document Type" required>
              <Select
                name="doc_type"
                defaultValue="minutes"
                options={[
                  { value: "agenda", label: "Agenda" },
                  { value: "minutes", label: "Minutes" },
                  { value: "executive_report", label: "Executive Report" },
                  { value: "resolution", label: "Resolution" },
                  { value: "policy", label: "Policy" },
                  { value: "committee_report", label: "Committee Report" },
                  { value: "project_update", label: "Project Update" },
                  { value: "handover", label: "Handover Note" },
                  { value: "other", label: "Other" },
                ]}
              />
            </FormField>
            <FormField id="doc-vis" label="Visibility" required>
              <Select
                name="visibility"
                defaultValue="members"
                options={[
                  { value: "public", label: "Public" },
                  { value: "members", label: "Verified Members" },
                  { value: "officers", label: "Officers Only" },
                  { value: "restricted", label: "Restricted" },
                ]}
              />
            </FormField>
            <FormField id="doc-date" label="Meeting / Reference Date">
              <Input name="meeting_date" type="date" />
            </FormField>
            <FormField
              id="doc-md"
              label="Document Content (Markdown / Text)"
              required
              className="sm:col-span-2"
            >
              <Textarea
                name="content_markdown"
                rows={4}
                required
                placeholder="Write or paste official document text..."
              />
            </FormField>
            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Saving document..."
                className="w-full sm:w-auto"
              >
                Create Document (v1)
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {!docs || docs.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-6" />}
          title="No governance documents yet"
          description="Create your first versioned document above."
        />
      ) : (
        <div className="space-y-4">
          {docs.map((doc) => {
            const docVersions = versionsByDoc.get(doc.id) ?? [];
            const latest = docVersions[0];
            return (
              <Card key={doc.id}>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="break-words">{doc.title}</CardTitle>
                      <StatusBadge status={doc.approval_status} />
                      <Badge variant="neutral">{doc.doc_type.replaceAll("_", " ")}</Badge>
                      <Badge variant="neutral">Visibility: {doc.visibility}</Badge>
                      <Badge variant="forest">
                        v{latest?.version_number ?? 1}
                      </Badge>
                    </div>
                    <CardDescription>
                      Date: {formatDate(doc.meeting_date, "Unspecified")} · Updated{" "}
                      {formatDateTime(doc.updated_at)}
                    </CardDescription>
                  </div>

                  {canApprove && (
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {doc.approval_status !== "approved" && (
                        <form action={approveDocumentAction}>
                          <input type="hidden" name="document_id" value={doc.id} />
                          <input type="hidden" name="next_status" value="approved" />
                          <ActionSubmitButton variant="primary" size="sm">
                            Approve &amp; Publish
                          </ActionSubmitButton>
                        </form>
                      )}
                      {doc.approval_status === "pending_review" && (
                        <form action={approveDocumentAction}>
                          <input type="hidden" name="document_id" value={doc.id} />
                          <input type="hidden" name="next_status" value="rejected" />
                          <ActionSubmitButton variant="danger" size="sm">
                            Reject
                          </ActionSubmitButton>
                        </form>
                      )}
                      {doc.approval_status !== "archived" && (
                        <form action={approveDocumentAction}>
                          <input type="hidden" name="document_id" value={doc.id} />
                          <input type="hidden" name="next_status" value="archived" />
                          <ActionSubmitButton variant="outline" size="sm">
                            Archive
                          </ActionSubmitButton>
                        </form>
                      )}
                      {doc.approval_status !== "approved" && (
                        <form action={deleteDocumentAction}>
                          <input type="hidden" name="document_id" value={doc.id} />
                          <ActionSubmitButton
                            variant="danger"
                            size="sm"
                            confirmMessage={`Permanently delete governance document "${doc.title}"?`}
                          >
                            Delete
                          </ActionSubmitButton>
                        </form>
                      )}
                    </div>
                  )}
                </CardHeader>

                <CardContent className="space-y-4">
                  {latest?.content_markdown && (
                    <div className="rounded-xl border border-border bg-canvas p-4 text-sm text-ink break-words whitespace-pre-line">
                      {latest.content_markdown}
                    </div>
                  )}

                  {docVersions.length > 1 && (
                    <details className="rounded-xl border border-border bg-canvas p-3">
                      <summary className="cursor-pointer text-xs font-semibold text-[#1C4425]">
                        View Older Versions ({docVersions.length - 1})
                      </summary>
                      <div className="mt-3 space-y-2.5">
                        {docVersions.slice(1).map((ver) => (
                          <div
                            key={ver.id}
                            className="rounded-lg border border-border bg-white p-3 text-xs space-y-1"
                          >
                            <p className="font-semibold text-ink">
                              Version v{ver.version_number} ·{" "}
                              {formatDateTime(ver.created_at)}
                            </p>
                            {ver.content_markdown && (
                              <p className="whitespace-pre-line text-muted">
                                {ver.content_markdown}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </details>
                  )}

                  <form
                    action={addDocumentVersionAction}
                    className="space-y-2 border-t border-border pt-3"
                  >
                    <input type="hidden" name="document_id" value={doc.id} />
                    <FormField
                      id={`ver-${doc.id}`}
                      label={`Upload New Version (v${(latest?.version_number ?? 0) + 1})`}
                      required
                    >
                      <Textarea
                        name="content_markdown"
                        rows={2}
                        required
                        placeholder="Revised text for next version..."
                      />
                    </FormField>
                    <ActionSubmitButton
                      variant="secondary"
                      size="sm"
                      className="w-full sm:w-auto"
                    >
                      Add Version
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
