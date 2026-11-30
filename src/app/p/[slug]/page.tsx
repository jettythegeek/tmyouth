import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { Badge, Breadcrumbs, Card, CardContent, buttonStyles } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";

interface CmsSection {
  heading?: string;
  body?: string;
}

function parseSections(raw: unknown): CmsSection[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      heading: typeof item.heading === "string" ? item.heading : undefined,
      body: typeof item.body === "string" ? item.body : undefined,
    }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: page } = await supabase
    .from("pages")
    .select("title, summary")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!page) {
    return { title: "Page Not Found" };
  }

  return {
    title: page.title,
    description: page.summary ?? undefined,
  };
}

export default async function PublicCmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, shellData, supabase] = await Promise.all([
    params,
    getPublicShellData(),
    createClient(),
  ]);

  const { data: page } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!page) {
    notFound();
  }

  const sections = parseSections(page.sections);

  return (
    <PublicShell {...shellData}>
      <div className="bg-[#F1F8E7] py-8 sm:py-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: page.title }]}
          />

          <header className="relative overflow-hidden rounded-3xl bg-[#1C4425] p-6 text-white sm:p-8">
            <div className="space-y-3">
              <Badge variant="neutral" className="border-white/20 bg-white/10 text-white">
                <FileText className="size-3.5" aria-hidden="true" />
                <span>Official TPYA Page</span>
              </Badge>
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
                {page.title}
              </h1>
              {page.summary && (
                <p className="max-w-2xl text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
                  {page.summary}
                </p>
              )}
              {page.published_at && (
                <p className="text-xs text-[#E5F0D5]/80">
                  Published {formatDate(page.published_at)}
                </p>
              )}
            </div>
          </header>

          <Card className="rounded-3xl border-[#DCE7D8] bg-white">
            <CardContent className="space-y-6 p-6 sm:p-8">
              {sections.length === 0 ? (
                <p className="text-sm text-muted">
                  This page does not have content sections yet.
                </p>
              ) : (
                sections.map((section, idx) => (
                  <section key={idx} className="space-y-2">
                    {section.heading && (
                      <h2 className="font-display text-xl font-bold text-[#1C4425]">
                        {section.heading}
                      </h2>
                    )}
                    {section.body && (
                      <div className="whitespace-pre-line text-sm leading-relaxed text-ink sm:text-base">
                        {section.body}
                      </div>
                    )}
                  </section>
                ))
              )}
            </CardContent>
          </Card>

          <div>
            <Link
              href="/"
              className={buttonStyles({ variant: "outline", pill: true })}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
