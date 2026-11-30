import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import {
  Badge,
  Breadcrumbs,
  Card,
  CardContent,
  buttonStyles,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";
import { ShareButton } from "./ShareButton";

interface AnnouncementDetailPageProps {
  params: Promise<{ slug: string }>;
}

const PRIORITY_BADGE_VARIANT: Record<string, "danger" | "gold" | "neutral"> = {
  urgent: "danger",
  important: "gold",
  normal: "neutral",
};

export async function generateMetadata({
  params,
}: AnnouncementDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("announcements")
    .select("title, excerpt")
    .eq("slug", slug)
    .eq("status", "published")
    .eq("audience", "public")
    .maybeSingle();

  if (!data) {
    return { title: "Announcement Not Found" };
  }

  return {
    title: data.title,
    description:
      data.excerpt ??
      "Official announcement from the Trademore Progressive Youth Association (TPYA).",
  };
}

export default async function AnnouncementDetailPage({
  params,
}: AnnouncementDetailPageProps) {
  const [{ slug }, shellData, supabase] = await Promise.all([
    params,
    getPublicShellData(),
    createClient(),
  ]);

  const { data: item } = await supabase
    .from("announcements")
    .select(
      "id, slug, title, excerpt, body, priority, cover_image_url, published_at, created_at",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .eq("audience", "public")
    .maybeSingle();

  if (!item) {
    notFound();
  }

  const paragraphs = item.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <PublicShell {...shellData}>
      <article className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Announcements", href: "/announcements" },
            { label: item.title },
          ]}
        />

        <Card>
          <CardContent className="space-y-6 p-5 sm:p-8">
            <header className="space-y-4 border-b border-border pb-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={PRIORITY_BADGE_VARIANT[item.priority] ?? "neutral"}
                >
                  {item.priority.charAt(0).toUpperCase() +
                    item.priority.slice(1)}
                </Badge>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  <span>
                    Published{" "}
                    {formatDate(item.published_at ?? item.created_at)}
                  </span>
                </span>
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl lg:text-4xl">
                {item.title}
              </h1>

              {item.excerpt && (
                <p className="text-base leading-relaxed text-muted sm:text-lg">
                  {item.excerpt}
                </p>
              )}

              <ShareButton title={item.title} />
            </header>

            {item.cover_image_url && (
              <div className="overflow-hidden rounded-2xl border border-border bg-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.cover_image_url}
                  alt={item.title}
                  className="max-h-96 w-full object-cover"
                />
              </div>
            )}

            <div className="space-y-4 text-base leading-relaxed text-ink/90">
              {paragraphs.length > 0 ? (
                paragraphs.map((para, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {para}
                  </p>
                ))
              ) : (
                <p className="whitespace-pre-line">{item.body}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <Link
            href="/announcements"
            className={buttonStyles({
              variant: "outline",
              className: "w-full sm:w-auto",
            })}
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>Back to all announcements</span>
          </Link>
          <Link
            href="/contact"
            className={buttonStyles({
              variant: "ghost",
              className: "w-full sm:w-auto",
            })}
          >
            <span>Have a question? Contact TPYA</span>
          </Link>
        </div>
      </article>
    </PublicShell>
  );
}
