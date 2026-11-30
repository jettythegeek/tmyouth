import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Scale } from "@/components/icons";
import {
  ConstitutionViewer,
  type ConstitutionVersionItem,
} from "@/components/constitution/ConstitutionViewer";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading, Reveal } from "@/components/animate-ui";
import {
  Card,
  CardContent,
  SparkAccent,
  StickerBadge,
  buttonStyles,
} from "@/components/ui";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Constitution",
  description:
    "Official TPYA Constitution viewer for Trademore Estate, Ubani, Umuahia, Abia State with searchable articles, version archive, and amendment history.",
};

interface ConstitutionPageProps {
  searchParams: Promise<{ version?: string }>;
}

async function resolveConstitutionPdfUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  pdfPath: string | null,
): Promise<string | null> {
  if (!pdfPath || !pdfPath.trim()) return null;
  const trimmed = pdfPath.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  const { data } = supabase.storage.from("public-media").getPublicUrl(trimmed);
  return data?.publicUrl ?? null;
}

export default async function ConstitutionPage({
  searchParams,
}: ConstitutionPageProps) {
  const [{ version: requestedVersionId }, shellData, supabase] =
    await Promise.all([
      searchParams,
      getPublicShellData(),
      createClient(),
    ]);

  const { data: versionRows } = await supabase
    .from("constitution_versions")
    .select(
      "id, version_label, title, preamble, effective_date, pdf_path, status, published_at",
    )
    .in("status", ["published", "archived"])
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  const availableVersions = versionRows ?? [];

  const headerSection = (subtitle: string) => (
    <section className="relative overflow-hidden bg-[#1C4425] py-10 text-white sm:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 right-4 h-64 w-64 rounded-full bg-[#D64215]/20 blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <StickerBadge variant="yellow" tilt="left">
                Official Charter
              </StickerBadge>
              <SparkAccent color="lime" className="size-5" />
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              <AnimatedHeading text="TPYA Constitution" />
            </h1>
            <p className="text-base leading-relaxed text-white/85">
              {subtitle}
            </p>
          </div>

          <div className="relative hidden size-28 shrink-0 overflow-hidden rounded-3xl border-2 border-white/15 bg-[#F1F8E7] shadow-lg sm:block">
            <Image
              src="/illustrations/hub-constitution.jpg"
              alt=""
              fill
              sizes="112px"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );

  if (availableVersions.length === 0) {
    return (
      <PublicShell {...shellData}>
        {headerSection(
          "Official governing charter, articles, and ratified amendments of Trademore Progressive Youth Association, Trademore Estate, Ubani, Umuahia, Abia State.",
        )}

        <div className="bg-[#F1F8E7] py-12 sm:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <Reveal>
              <Card className="rounded-3xl border-[#1C4425]/12 bg-white">
              <CardContent className="grid items-center gap-8 p-6 sm:p-10 md:grid-cols-[240px_1fr]">
                <div className="relative mx-auto aspect-[4/3] w-full max-w-[240px] overflow-hidden rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7]">
                  <Image
                    src="/illustrations/empty-governance.jpg"
                    alt="Illustration representing pending TPYA Constitution adoption"
                    fill
                    preload
                    sizes="240px"
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0 space-y-4">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#D64215]">
                    <Scale className="size-4 shrink-0" aria-hidden="true" />
                    <span>Honest Governance Notice</span>
                  </div>

                  <div className="space-y-2">
                    <h2 className="font-display text-2xl font-bold tracking-tight text-[#1C4425]">
                      Official Constitution Pending Adoption
                    </h2>
                    <p className="text-sm leading-relaxed text-[#385147] sm:text-base">
                      No constitution version has been formally ratified and
                      published yet. Once adopted by the General Assembly in
                      Trademore Estate, Ubani, Umuahia and released by the TPYA
                      Secretariat, the full searchable document and amendment
                      history will appear here.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <Link
                      href="/join"
                      className={buttonStyles({
                        variant: "orange",
                        pill: true,
                        className:
                          "!bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] px-6",
                      })}
                    >
                      <span>Become a member</span>
                      <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/about"
                      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#1C4425] underline-offset-4 hover:underline"
                    >
                      <span>About TPYA</span>
                      <ArrowRight
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </CardContent>
              </Card>
            </Reveal>
          </div>
        </div>
      </PublicShell>
    );
  }

  const selectedRaw =
    availableVersions.find((v) => v.id === requestedVersionId) ??
    availableVersions.find((v) => v.status === "published") ??
    availableVersions[0];

  const [articlesRes, amendmentsRes, versionsWithPdf] = await Promise.all([
    supabase
      .from("constitution_articles")
      .select("id, article_number, slug, title, body, sort_order")
      .eq("version_id", selectedRaw.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("constitution_amendments")
      .select("id, title, summary, affected_articles, adopted_date")
      .eq("version_id", selectedRaw.id)
      .order("adopted_date", { ascending: false, nullsFirst: false }),
    Promise.all(
      availableVersions.map(async (v): Promise<ConstitutionVersionItem> => ({
        id: v.id,
        version_label: v.version_label,
        title: v.title,
        preamble: v.preamble,
        effective_date: v.effective_date,
        status: v.status,
        published_at: v.published_at,
        pdfDownloadUrl: await resolveConstitutionPdfUrl(supabase, v.pdf_path),
      })),
    ),
  ]);

  const activeVersion =
    versionsWithPdf.find((v) => v.id === selectedRaw.id) ?? versionsWithPdf[0];

  return (
    <PublicShell {...shellData}>
      {headerSection(
        "Search articles, browse by section, or review official amendments and archived versions for Trademore Estate, Ubani, Umuahia.",
      )}

      <div className="bg-[#F1F8E7] py-10 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ConstitutionViewer
            versions={versionsWithPdf}
            activeVersion={activeVersion}
            articles={articlesRes.data ?? []}
            amendments={amendmentsRes.data ?? []}
          />
        </div>
      </div>
    </PublicShell>
  );
}
