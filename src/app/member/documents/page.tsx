import Link from "next/link";
import { Download, FileText, X } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import type { Database } from "@/types/database";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  SearchFilterBar,
  buttonStyles,
} from "@/components/ui";

export default async function MemberDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; doc_type?: string }>;
}) {
  const ctx = await requireAuth("/member/documents");
  const params = await searchParams;

  if (!isFeatureEnabled(ctx.featureFlags, "documents")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Governance Documents"
          description="Approved meeting minutes, policies, and association records."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Documents" },
          ]}
        />
        <FeatureGateNotice
          title="Document Vault Is Currently Paused"
          description="TPYA leadership has temporarily paused the Governance Documents module in Settings."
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
  const q = params.q?.trim() || "";
  const docType = params.doc_type?.trim() || "";

  const allowedVisibilities = ctx.isOfficer
    ? ["public", "members", "officers"]
    : ["public", "members"];

  let docQuery = supabase
    .from("documents")
    .select("*")
    .eq("approval_status", "approved")
    .in("visibility", allowedVisibilities)
    .order("published_at", { ascending: false });

  if (docType) {
    docQuery = docQuery.eq("doc_type", docType);
  }
  if (q) {
    docQuery = docQuery.ilike("title", `%${q}%`);
  }

  const { data: documents } = await docQuery;
  const docIds = (documents ?? []).map((d) => d.id);

  type DocumentVersionRow =
    Database["public"]["Tables"]["document_versions"]["Row"];
  let versions: DocumentVersionRow[] = [];
  if (docIds.length > 0) {
    const { data } = await supabase
      .from("document_versions")
      .select("*")
      .in("document_id", docIds)
      .order("version_number", { ascending: false });
    versions = data ?? [];
  }

  // Build signed download URLs for private-documents files
  const signedUrlMap = new Map<string, string>();
  await Promise.all(
    versions.map(async (v) => {
      if (!v.file_path) return;
      if (v.file_path.startsWith("http")) {
        signedUrlMap.set(v.id, v.file_path);
        return;
      }
      const { data } = await supabase.storage
        .from("private-documents")
        .createSignedUrl(v.file_path, 3600);
      if (data?.signedUrl) {
        signedUrlMap.set(v.id, data.signedUrl);
      }
    }),
  );

  const versionsByDoc = new Map<string, DocumentVersionRow[]>();
  for (const v of versions) {
    const list = versionsByDoc.get(v.document_id) ?? [];
    list.push(v);
    versionsByDoc.set(v.document_id, list);
  }

  const hasFilters = Boolean(q || docType);
  const filterSelects = [
    {
      name: "doc_type",
      label: "Document Type",
      value: docType,
      options: [
        { value: "", label: "All Types" },
        { value: "agenda", label: "Agenda" },
        { value: "minutes", label: "Meeting Minutes" },
        { value: "executive_report", label: "Executive Report" },
        { value: "resolution", label: "Resolution" },
        { value: "policy", label: "Policy" },
        { value: "committee_report", label: "Committee Report" },
        { value: "project_update", label: "Project Update" },
        { value: "handover", label: "Handover Note" },
        { value: "other", label: "Other" },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-4 sm:space-y-6">
      <MemberPageHeader
        title="Documents"
        description="Browse approved minutes, policies, and association governance files."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Documents" },
        ]}
        actions={
          <SearchFilterBar
            mode="trigger-only"
            triggerClassName="sm:hidden"
            action="/member/documents"
            title="Filter Documents"
            searchValue={q}
            searchPlaceholder="Search document titles..."
            searchLabel="Search documents"
            selects={filterSelects}
            resetHref="/member/documents"
            submitLabel="Apply"
          />
        }
      />

      <SearchFilterBar
        mode="desktop-inline"
        action="/member/documents"
        title="Filter documents"
        searchValue={q}
        searchPlaceholder="Search document titles..."
        searchLabel="Search documents"
        selects={filterSelects}
        resetHref="/member/documents"
        submitLabel="Filter"
      />

      {hasFilters && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs sm:hidden">
          <span className="truncate font-medium text-[#1C4425]">
            Filtered
            {[q ? `"${q}"` : null, docType || null].filter(Boolean).join(" · ")
              ? `: ${[q ? `"${q}"` : null, docType || null].filter(Boolean).join(" · ")}`
              : ""}
          </span>
          <Link
            href="/member/documents"
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[#FFF1EB] px-2.5 font-semibold text-[#B5340E]"
          >
            <X className="size-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Link>
        </div>
      )}

      {!documents || documents.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-6" />}
          title="No approved documents found"
          description="Approved association documents visible to your membership tier will appear here."
        />
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {documents.map((doc) => {
            const docVersions = versionsByDoc.get(doc.id) ?? [];
            const latest = docVersions[0] ?? null;
            const latestUrl = latest ? signedUrlMap.get(latest.id) : null;

            return (
              <Card key={doc.id} className="rounded-2xl">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="forest">{doc.doc_type}</Badge>
                      {(doc.visibility === "officers" ||
                        doc.visibility === "members") && (
                        <Badge
                          variant={
                            doc.visibility === "officers" ? "gold" : "info"
                          }
                        >
                          {doc.visibility}
                        </Badge>
                      )}
                      {latest && (
                        <Badge variant="neutral">v{latest.version_number}</Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted">
                      {doc.meeting_date
                        ? `Meeting: ${formatDate(doc.meeting_date)}`
                        : formatDate(doc.published_at ?? doc.created_at)}
                    </span>
                  </div>
                  <CardTitle className="pt-1 text-base sm:text-lg">{doc.title}</CardTitle>
                  {docVersions.length > 1 && (
                    <CardDescription>
                      {docVersions.length} versions available
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-3 pt-2">
                  {latest?.content_markdown && (
                    <details className="rounded-xl border border-border bg-canvas p-3">
                      <summary className="flex min-h-10 cursor-pointer items-center text-sm font-semibold text-forest-dark">
                        Read Document Content (v{latest.version_number})
                      </summary>
                      <div className="mt-2.5 break-words whitespace-pre-line text-sm text-ink/90 leading-relaxed">
                        {latest.content_markdown}
                      </div>
                    </details>
                  )}

                  {latestUrl && (
                    <a
                      href={latestUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonStyles({
                        variant: "primary",
                        size: "sm",
                        className: "w-full sm:w-auto",
                      })}
                    >
                      <Download className="size-4 shrink-0" aria-hidden="true" />
                      <span>Download Latest File (v{latest!.version_number})</span>
                    </a>
                  )}

                  {docVersions.length > 1 && (
                    <div className="space-y-2 border-t border-border pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Previous Versions
                      </p>
                      <ul className="space-y-2">
                        {docVersions.slice(1).map((ver) => {
                          const verUrl = signedUrlMap.get(ver.id);
                          return (
                            <li
                              key={ver.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted"
                            >
                              <span>
                                Version {ver.version_number} ·{" "}
                                {formatDate(ver.created_at)}
                              </span>
                              {verUrl && (
                                <a
                                  href={verUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-forest hover:bg-soft hover:underline"
                                >
                                  Download v{ver.version_number}
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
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
