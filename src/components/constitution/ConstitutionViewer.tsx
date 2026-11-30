"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  ChevronDown,
  Download,
  FileText,
  History,
  Link2,
  Search,
  X,
} from "@/components/icons";
import { AutoHeight } from "@/components/animate-ui";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";
import { formatDate } from "@/lib/format";

export interface ConstitutionVersionItem {
  id: string;
  version_label: string;
  title: string;
  preamble: string | null;
  effective_date: string | null;
  status: string;
  published_at: string | null;
  pdfDownloadUrl: string | null;
}

export interface ConstitutionArticleItem {
  id: string;
  article_number: string;
  slug: string;
  title: string;
  body: string;
  sort_order: number;
}

export interface ConstitutionAmendmentItem {
  id: string;
  title: string;
  summary: string;
  affected_articles: string | null;
  adopted_date: string | null;
}

export interface ConstitutionViewerProps {
  versions: ConstitutionVersionItem[];
  activeVersion: ConstitutionVersionItem;
  articles: ConstitutionArticleItem[];
  amendments: ConstitutionAmendmentItem[];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) {
    return <>{text}</>;
  }
  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(regex);
  const lowerQuery = trimmed.toLowerCase();

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === lowerQuery ? (
          <mark
            key={`${index}-${part}`}
            className="rounded bg-[#fbf3df] px-0.5 text-ink underline decoration-gold/70"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={`${index}-${part}`}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

export function ConstitutionViewer({
  versions,
  activeVersion,
  articles,
  amendments,
}: ConstitutionViewerProps) {
  const [query, setQuery] = React.useState("");
  const [mobileTocOpen, setMobileTocOpen] = React.useState(false);
  const [copiedSlug, setCopiedSlug] = React.useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredArticles = React.useMemo(() => {
    if (!normalizedQuery) return articles;
    return articles.filter(
      (article) =>
        article.article_number.toLowerCase().includes(normalizedQuery) ||
        article.title.toLowerCase().includes(normalizedQuery) ||
        article.body.toLowerCase().includes(normalizedQuery),
    );
  }, [articles, normalizedQuery]);

  const handleCopyDeepLink = React.useCallback(async (slug: string) => {
    const hash = `#article-${slug}`;
    try {
      const url = `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`;
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      window.setTimeout(() => {
        setCopiedSlug((prev) => (prev === slug ? null : prev));
      }, 2000);
    } catch {
      window.location.hash = hash;
    }
  }, []);

  return (
    <div className="space-y-8">
      {/* Header Summary Card */}
      <Card className="border-forest/20 bg-surface">
        <CardContent className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={activeVersion.status} />
            <Badge variant="gold">Version {activeVersion.version_label}</Badge>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                {activeVersion.title}
              </h2>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                <span>
                  Effective Date:{" "}
                  <strong className="text-ink">
                    {formatDate(activeVersion.effective_date)}
                  </strong>
                </span>
                {activeVersion.published_at && (
                  <span>
                    Published:{" "}
                    <strong className="text-ink">
                      {formatDate(activeVersion.published_at)}
                    </strong>
                  </span>
                )}
                <span>
                  Articles: <strong className="text-ink">{articles.length}</strong>
                </span>
              </div>
            </div>

            {activeVersion.pdfDownloadUrl && (
              <a
                href={activeVersion.pdfDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({ variant: "primary", size: "md" })}
              >
                <Download className="size-4" aria-hidden="true" />
                <span>Download Official PDF</span>
              </a>
            )}
          </div>

          {/* Version Switcher when archived versions exist */}
          {versions.length > 1 && (
            <nav
              aria-label="Constitution versions"
              className="border-t border-border pt-4"
            >
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                Available Versions
              </p>
              <ul className="flex flex-wrap gap-2">
                {versions.map((ver) => {
                  const isCurrent = ver.id === activeVersion.id;
                  return (
                    <li key={ver.id}>
                      <Link
                        href={`/constitution?version=${encodeURIComponent(ver.id)}`}
                        aria-current={isCurrent ? "page" : undefined}
                        className={[
                          "inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors",
                          isCurrent
                            ? "border-forest bg-forest text-white"
                            : "border-border bg-canvas text-ink hover:bg-soft",
                        ].join(" ")}
                      >
                        <span>{ver.version_label}</span>
                        <span className="text-xs opacity-80">
                          ({ver.status === "published" ? "Current" : "Archived"})
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </CardContent>
      </Card>

      {/* Search Bar */}
      <search className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="constitution-search"
              className="text-sm font-semibold text-ink"
            >
              Search articles &amp; clauses
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute inset-y-0 left-3.5 my-auto size-4 text-muted"
                aria-hidden="true"
              />
              <Input
                id="constitution-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by article number, keyword, or clause..."
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                className="pl-10 pr-10"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear constitution search"
                  className="absolute inset-y-0 right-0.5 my-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted hover:bg-soft hover:text-ink cursor-pointer"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <p
            role="status"
            aria-live="polite"
            className="text-sm font-medium text-muted sm:pb-2.5"
          >
            {normalizedQuery
              ? `${filteredArticles.length} matching ${filteredArticles.length === 1 ? "article" : "articles"}`
              : `Showing all ${articles.length} articles`}
          </p>
        </form>
      </search>

      {/* Mobile Collapsible Table of Contents */}
      {articles.length > 0 && (
        <div className="lg:hidden">
          <div className="rounded-2xl border border-border bg-surface shadow-xs">
            <button
              type="button"
              aria-expanded={mobileTocOpen}
              aria-controls="mobile-constitution-toc"
              onClick={() => setMobileTocOpen((prev) => !prev)}
              className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left font-display text-base font-semibold text-ink cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="size-4.5 text-forest" aria-hidden="true" />
                <span>Table of Contents ({articles.length})</span>
              </span>
              <ChevronDown
                className={[
                  "size-5 text-muted transition-transform duration-200",
                  mobileTocOpen ? "rotate-180" : "",
                ].join(" ")}
                aria-hidden="true"
              />
            </button>

            <AutoHeight deps={[mobileTocOpen, articles.length]}>
              {mobileTocOpen && (
                <nav
                  id="mobile-constitution-toc"
                  aria-label="Constitution table of contents (mobile)"
                  className="border-t border-border px-3 py-3"
                >
                  <ol className="space-y-1">
                    {articles.map((article) => (
                      <li key={article.id} className="min-w-0">
                        <a
                          href={`#article-${article.slug}`}
                          onClick={() => setMobileTocOpen(false)}
                          className="flex min-h-11 min-w-0 items-center rounded-xl px-3 py-2 text-sm text-ink hover:bg-soft hover:text-forest-dark"
                        >
                          <span className="font-semibold text-forest mr-2 shrink-0">
                            {article.article_number}:
                          </span>
                          <span className="min-w-0 truncate">{article.title}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}
            </AutoHeight>
          </div>
        </div>
      )}

      {/* Main Content + Desktop Sticky TOC */}
      <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:items-start">
        {/* Desktop Sticky TOC */}
        {articles.length > 0 && (
          <aside className="hidden lg:block lg:sticky lg:top-24">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BookOpen
                    className="size-4 text-forest"
                    aria-hidden="true"
                  />
                  <span>Table of Contents</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <nav aria-label="Constitution table of contents">
                  <ol className="space-y-1 text-sm">
                    {articles.map((article) => (
                      <li key={article.id}>
                        <a
                          href={`#article-${article.slug}`}
                          className="flex min-h-10 items-start gap-2 rounded-xl px-2.5 py-2 text-muted hover:bg-soft hover:text-forest-dark"
                        >
                          <span className="font-semibold text-forest shrink-0">
                            {article.article_number}
                          </span>
                          <span className="leading-snug">{article.title}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              </CardContent>
            </Card>
          </aside>
        )}

        {/* Preamble & Articles */}
        <div className="space-y-6 min-w-0">
          {activeVersion.preamble && (
            <Card className="border-forest/15 bg-soft/45">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText
                    className="size-5 text-forest"
                    aria-hidden="true"
                  />
                  <span>Preamble</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink sm:text-base">
                  <HighlightText text={activeVersion.preamble} query={query} />
                </p>
              </CardContent>
            </Card>
          )}

          {filteredArticles.length > 0 ? (
            <div className="space-y-4">
              {filteredArticles.map((article) => {
                const isCopied = copiedSlug === article.slug;
                return (
                  <article
                    key={article.id}
                    id={`article-${article.slug}`}
                    className="scroll-mt-24 rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-7"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-forest">
                          <HighlightText
                            text={article.article_number}
                            query={query}
                          />
                        </p>
                        <h3 className="font-display text-xl font-bold text-ink break-words">
                          <HighlightText text={article.title} query={query} />
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyDeepLink(article.slug)}
                        aria-label={`Copy link to ${article.article_number}: ${article.title}`}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-canvas px-3 py-1.5 text-xs font-semibold text-muted hover:bg-soft hover:text-forest-dark cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check
                              className="size-3.5 text-forest"
                              aria-hidden="true"
                            />
                            <span>Link copied</span>
                          </>
                        ) : (
                          <>
                            <Link2 className="size-3.5" aria-hidden="true" />
                            <span>Copy link</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink/90 sm:text-base">
                      <HighlightText text={article.body} query={query} />
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Search className="size-5" />}
              title="No matching articles found"
              description="Try a different keyword or clear the search filter to read the full constitution."
              action={
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className={buttonStyles({ variant: "outline" })}
                >
                  Clear search
                </button>
              }
            />
          )}

          {/* Amendment History */}
          <section aria-labelledby="amendments-heading" className="pt-2">
            <Card>
              <CardHeader>
                <CardTitle
                  id="amendments-heading"
                  className="flex items-center gap-2 text-lg"
                >
                  <History
                    className="size-5 text-forest"
                    aria-hidden="true"
                  />
                  <span>Amendment History</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {amendments.length > 0 ? (
                  <ul className="space-y-4">
                    {amendments.map((amendment) => (
                      <li
                        key={amendment.id}
                        className="rounded-xl border border-border bg-canvas/70 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-display text-base font-bold text-ink">
                            {amendment.title}
                          </h4>
                          {amendment.adopted_date && (
                            <span className="text-xs font-medium text-muted">
                              Adopted: {formatDate(amendment.adopted_date)}
                            </span>
                          )}
                        </div>
                        {amendment.affected_articles && (
                          <p className="mt-1 text-xs font-semibold text-forest">
                            Affected Articles: {amendment.affected_articles}
                          </p>
                        )}
                        <p className="mt-2 text-sm leading-relaxed text-muted">
                          {amendment.summary}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">
                    No amendments have been recorded for this constitution
                    version.
                  </p>
                )}
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
