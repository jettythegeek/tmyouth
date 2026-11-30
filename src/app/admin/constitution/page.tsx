import { Lock, Shield, Trash2 } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";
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
  ToastBanner,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  addConstitutionAmendmentAction,
  addConstitutionArticleAction,
  archiveConstitutionVersionAction,
  createConstitutionDraftAction,
  deleteConstitutionArticleAction,
  deleteConstitutionDraftAction,
  publishConstitutionVersionAction,
  updateConstitutionDraftAction,
} from "./actions";

export default async function AdminConstitutionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (
    !hasAnyPermission(ctx.permissions, [
      "constitution.edit",
      "constitution.approve",
    ])
  ) {
    return (
      <AccessDeniedPanel
        requiredPermission="constitution.edit or constitution.approve"
        description="Drafting or publishing the TPYA Constitution requires constitution.edit or constitution.approve."
      />
    );
  }

  const canApprove = hasPermission(ctx.permissions, "constitution.approve");
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [{ data: versions, error }, { data: articles }, { data: amendments }] =
    await Promise.all([
      supabase
        .from("constitution_versions")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("constitution_articles")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase
        .from("constitution_amendments")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

  const articlesByVersion = new Map<string, NonNullable<typeof articles>>();
  for (const art of articles ?? []) {
    const list = articlesByVersion.get(art.version_id) ?? [];
    list.push(art);
    articlesByVersion.set(art.version_id, list);
  }

  const amendmentsByVersion = new Map<string, NonNullable<typeof amendments>>();
  for (const am of amendments ?? []) {
    const list = amendmentsByVersion.get(am.version_id) ?? [];
    list.push(am);
    amendmentsByVersion.set(am.version_id, list);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Constitution & Amendments Console"
        description="Draft constitution versions, manage articles and amendments, preview structured HTML, and publish immutable versions upon adoption."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Constitution" },
        ]}
        badges={
          <Badge variant="neutral">{versions?.length ?? 0} versions</Badge>
        }
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <ToastBanner
        variant="info"
        title="Immutability Safeguard"
        message="Once a constitution version is published via constitution.approve, database triggers lock it and its articles permanently. Subsequent revisions must be drafted as a new version."
      />

      <Card>
        <CardHeader>
          <CardTitle>Create Draft Constitution Version</CardTitle>
          <CardDescription>
            Prepare a new draft version before adding structured articles and submitting for approval.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={createConstitutionDraftAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField id="const-label" label="Version Label" required>
              <Input name="version_label" required placeholder="e.g. v1.0-2026" />
            </FormField>
            <FormField id="const-effective" label="Proposed Effective Date">
              <Input name="effective_date" type="date" />
            </FormField>
            <FormField
              id="const-title"
              label="Constitution Title"
              required
              className="sm:col-span-2"
            >
              <Input
                name="title"
                required
                placeholder="e.g. Constitution of Trademore Progressive Youth Association"
              />
            </FormField>
            <FormField id="const-preamble" label="Preamble" className="sm:col-span-2">
              <Textarea
                name="preamble"
                rows={3}
                placeholder="Enter official preamble..."
              />
            </FormField>
            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Creating draft..."
                className="w-full sm:w-auto"
              >
                Create Draft Version
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {!versions || versions.length === 0 ? (
        <EmptyState
          icon={<Shield className="size-6" />}
          title="No constitution versions yet"
          description="Create a draft constitution version above to begin drafting articles."
        />
      ) : (
        <div className="space-y-6">
          {versions.map((ver) => {
            const verArticles = articlesByVersion.get(ver.id) ?? [];
            const verAmendments = amendmentsByVersion.get(ver.id) ?? [];

            return (
              <Card key={ver.id}>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="break-words">
                        {ver.version_label} — {ver.title}
                      </CardTitle>
                      <StatusBadge status={ver.status} />
                      {ver.is_immutable && (
                        <Badge variant="forest">
                          <Lock className="size-3" aria-hidden="true" />
                          <span>Immutable</span>
                        </Badge>
                      )}
                    </div>
                    <CardDescription>
                      Effective: {formatDate(ver.effective_date, "Pending")} · Created{" "}
                      {formatDateTime(ver.created_at)}
                      {ver.published_at
                        ? ` · Published ${formatDateTime(ver.published_at)}`
                        : ""}
                    </CardDescription>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {canApprove && !ver.is_immutable && ver.status !== "published" && (
                      <form action={publishConstitutionVersionAction} className="w-full sm:w-auto">
                        <input type="hidden" name="version_id" value={ver.id} />
                        <ActionSubmitButton
                          variant="primary"
                          size="sm"
                          pendingLabel="Publishing..."
                          confirmMessage={`Publish "${ver.version_label}" as the official immutable TPYA Constitution? Published versions cannot be edited later.`}
                          className="w-full sm:w-auto"
                        >
                          Publish Immutable Version
                        </ActionSubmitButton>
                      </form>
                    )}
                    {!ver.is_immutable && (
                      <form action={deleteConstitutionDraftAction} className="w-full sm:w-auto">
                        <input type="hidden" name="version_id" value={ver.id} />
                        <ActionSubmitButton
                          variant="danger"
                          size="sm"
                          confirmMessage={`Delete draft constitution "${ver.version_label}" and all its draft articles?`}
                          className="w-full sm:w-auto"
                        >
                          Delete Draft
                        </ActionSubmitButton>
                      </form>
                    )}
                    {canApprove && ver.status === "published" && (
                      <form action={archiveConstitutionVersionAction} className="w-full sm:w-auto">
                        <input type="hidden" name="version_id" value={ver.id} />
                        <ActionSubmitButton
                          variant="outline"
                          size="sm"
                          confirmMessage={`Archive published constitution "${ver.version_label}"?`}
                          className="w-full sm:w-auto"
                        >
                          Archive Version
                        </ActionSubmitButton>
                      </form>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  {!ver.is_immutable && (
                    <details className="rounded-xl border border-border bg-canvas p-3">
                      <summary className="cursor-pointer text-sm font-semibold text-[#1C4425]">
                        Edit Draft Metadata &amp; Preamble
                      </summary>
                      <form
                        action={updateConstitutionDraftAction}
                        className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
                      >
                        <input type="hidden" name="version_id" value={ver.id} />
                        <FormField
                          id={`edit-ver-label-${ver.id}`}
                          label="Version Label"
                          required
                        >
                          <Input
                            name="version_label"
                            defaultValue={ver.version_label}
                            required
                          />
                        </FormField>
                        <FormField
                          id={`edit-ver-date-${ver.id}`}
                          label="Effective Date"
                        >
                          <Input
                            name="effective_date"
                            type="date"
                            defaultValue={ver.effective_date ?? ""}
                          />
                        </FormField>
                        <FormField
                          id={`edit-ver-title-${ver.id}`}
                          label="Constitution Title"
                          required
                          className="sm:col-span-2"
                        >
                          <Input name="title" defaultValue={ver.title} required />
                        </FormField>
                        <FormField
                          id={`edit-ver-preamble-${ver.id}`}
                          label="Preamble"
                          className="sm:col-span-2"
                        >
                          <Textarea
                            name="preamble"
                            rows={3}
                            defaultValue={ver.preamble ?? ""}
                          />
                        </FormField>
                        <div className="sm:col-span-2">
                          <ActionSubmitButton
                            variant="secondary"
                            size="sm"
                            pendingLabel="Saving..."
                          >
                            Save Draft Metadata
                          </ActionSubmitButton>
                        </div>
                      </form>
                    </details>
                  )}
                  {/* Structured HTML Preview */}
                  <section
                    aria-label={`Preview of ${ver.version_label}`}
                    className="rounded-xl border border-border bg-canvas p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                      <h4 className="font-display text-sm font-bold uppercase tracking-wider text-forest-dark">
                        Structured Document Preview
                      </h4>
                      <span className="text-xs text-muted">
                        {verArticles.length} articles · {verAmendments.length} amendments
                      </span>
                    </div>

                    {ver.preamble && (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Preamble
                        </p>
                        <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                          {ver.preamble}
                        </p>
                      </div>
                    )}

                    {verArticles.length === 0 ? (
                      <p className="text-sm text-muted italic">
                        No articles added to this version yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {verArticles.map((article) => (
                          <article
                            key={article.id}
                            className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h5 className="min-w-0 flex-1 break-words font-display font-semibold text-ink">
                                {article.article_number}: {article.title}
                              </h5>
                              {!ver.is_immutable && (
                                <form action={deleteConstitutionArticleAction} className="shrink-0">
                                  <input
                                    type="hidden"
                                    name="article_id"
                                    value={article.id}
                                  />
                                  <input
                                    type="hidden"
                                    name="version_id"
                                    value={ver.id}
                                  />
                                  <ActionSubmitButton
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`Delete ${article.article_number}`}
                                  >
                                    <Trash2 className="size-4 text-[#b42318]" aria-hidden="true" />
                                  </ActionSubmitButton>
                                </form>
                              )}
                            </div>
                            <p className="text-sm text-ink/90 leading-relaxed whitespace-pre-line">
                              {article.body}
                            </p>
                          </article>
                        ))}
                      </div>
                    )}

                    {verAmendments.length > 0 && (
                      <div className="space-y-2 border-t border-border pt-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Amendment History
                        </p>
                        {verAmendments.map((am) => (
                          <div
                            key={am.id}
                            className="rounded-xl border border-border bg-surface p-3 text-sm"
                          >
                            <p className="font-semibold text-ink">{am.title}</p>
                            <p className="text-xs text-muted">
                              {am.affected_articles
                                ? `Articles: ${am.affected_articles} · `
                                : ""}
                              {am.adopted_date
                                ? `Adopted ${formatDate(am.adopted_date)}`
                                : ""}
                            </p>
                            <p className="mt-1 text-ink/90">{am.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Editable Forms when NOT immutable */}
                  {!ver.is_immutable && (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <form
                        action={addConstitutionArticleAction}
                        className="space-y-3 rounded-xl border border-border p-4"
                      >
                        <h4 className="font-display text-base font-semibold text-ink">
                          Add Article to {ver.version_label}
                        </h4>
                        <input type="hidden" name="version_id" value={ver.id} />
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <FormField
                            id={`art-num-${ver.id}`}
                            label="Article Number"
                            required
                          >
                            <Input
                              name="article_number"
                              required
                              placeholder="e.g. Article III"
                            />
                          </FormField>
                          <FormField id={`art-order-${ver.id}`} label="Sort Order">
                            <Input
                              name="sort_order"
                              type="number"
                              defaultValue={verArticles.length + 1}
                              min={0}
                            />
                          </FormField>
                        </div>
                        <FormField id={`art-title-${ver.id}`} label="Article Title" required>
                          <Input
                            name="title"
                            required
                            placeholder="e.g. Executive Committee"
                          />
                        </FormField>
                        <FormField id={`art-body-${ver.id}`} label="Article Text" required>
                          <Textarea
                            name="body"
                            rows={4}
                            required
                            placeholder="Full article clauses..."
                          />
                        </FormField>
                        <ActionSubmitButton variant="secondary" size="sm" className="w-full sm:w-auto">
                          Add Article
                        </ActionSubmitButton>
                      </form>

                      <form
                        action={addConstitutionAmendmentAction}
                        className="space-y-3 rounded-xl border border-border p-4"
                      >
                        <h4 className="font-display text-base font-semibold text-ink">
                          Record Amendment for {ver.version_label}
                        </h4>
                        <input type="hidden" name="version_id" value={ver.id} />
                        <FormField
                          id={`am-title-${ver.id}`}
                          label="Amendment Title"
                          required
                        >
                          <Input
                            name="title"
                            required
                            placeholder="e.g. Amendment 1: Youth Age Bracket"
                          />
                        </FormField>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <FormField
                            id={`am-articles-${ver.id}`}
                            label="Affected Articles"
                          >
                            <Input
                              name="affected_articles"
                              placeholder="e.g. Article II, Sec 1"
                            />
                          </FormField>
                          <FormField id={`am-date-${ver.id}`} label="Adopted Date">
                            <Input name="adopted_date" type="date" />
                          </FormField>
                        </div>
                        <FormField id={`am-summary-${ver.id}`} label="Summary" required>
                          <Textarea
                            name="summary"
                            rows={4}
                            required
                            placeholder="Describe what changed and approval resolution..."
                          />
                        </FormField>
                        <ActionSubmitButton variant="outline" size="sm" className="w-full sm:w-auto">
                          Add Amendment Record
                        </ActionSubmitButton>
                      </form>
                    </div>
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
