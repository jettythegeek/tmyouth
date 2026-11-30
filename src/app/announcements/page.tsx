import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Megaphone, Search } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { AnimatedHeading, RevealGroup } from "@/components/animate-ui";
import { PushNotificationManager } from "@/components/pwa/PushNotificationManager";
import {
  Badge,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  SparkAccent,
  StickerBadge,
  buttonStyles,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getPublicShellData } from "@/lib/public-shell-props";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Announcements",
  description:
    "Official public announcements, notices, and community updates from the Trademore Progressive Youth Association (TPYA) in Trademore Estate, Ubani, Umuahia.",
};

const PRIORITY_BADGE_VARIANT: Record<string, "danger" | "gold" | "neutral"> = {
  urgent: "danger",
  important: "gold",
  normal: "neutral",
};

interface AnnouncementsPageProps {
  searchParams: Promise<{ q?: string; priority?: string }>;
}

export default async function AnnouncementsPage({
  searchParams,
}: AnnouncementsPageProps) {
  const [{ q = "", priority = "" }, shellData, supabase] = await Promise.all([
    searchParams,
    getPublicShellData(),
    createClient(),
  ]);

  const selectedPriority = ["normal", "important", "urgent"].includes(priority)
    ? priority
    : "";

  let queryBuilder = supabase
    .from("announcements")
    .select(
      "id, slug, title, excerpt, body, priority, published_at, created_at",
    )
    .eq("status", "published")
    .eq("audience", "public")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (selectedPriority) {
    queryBuilder = queryBuilder.eq("priority", selectedPriority);
  }

  const { data: rows } = await queryBuilder;
  const trimmedQ = q.trim().toLowerCase();

  const announcements = (rows ?? []).filter((item) => {
    if (!trimmedQ) return true;
    return (
      item.title.toLowerCase().includes(trimmedQ) ||
      (item.excerpt ?? "").toLowerCase().includes(trimmedQ) ||
      item.body.toLowerCase().includes(trimmedQ)
    );
  });

  return (
    <PublicShell {...shellData}>
      {/* Color-Blocked Forest Green App Header */}
      <section className="relative overflow-hidden bg-[#1C4425] py-10 text-white sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-4 h-64 w-64 rounded-full bg-[#D64215]/25 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <StickerBadge
                  variant="orange"
                  tilt="left"
                  className="bg-[#D64215] text-white"
                >
                  Notice Board
                </StickerBadge>
                <SparkAccent color="yellow" className="size-5" />
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                <AnimatedHeading text="Official Announcements" />
              </h1>
              <p className="text-base leading-relaxed text-white/85">
                Verified public notices, general meeting updates, and community
                bulletins across Trademore Estate, Ubani, Umuahia, Abia State.
              </p>
            </div>

            <div className="relative hidden size-28 shrink-0 overflow-hidden rounded-3xl border-2 border-white/15 bg-[#F1F8E7] shadow-lg sm:block">
              <Image
                src="/illustrations/hub-announcements.jpg"
                alt=""
                fill
                sizes="112px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="bg-[#F1F8E7] py-10 sm:py-14">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <PushNotificationManager compact signedIn={Boolean(shellData.user)} />

          {/* Search & Filter Landmark */}
          <search className="rounded-3xl border border-[#1C4425]/12 bg-white p-4 shadow-xs sm:p-5">
            <form
              action="/announcements"
              method="GET"
              className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="announcements-q"
                  className="text-sm font-semibold text-[#1C4425]"
                >
                  Search announcements
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute inset-y-0 left-3.5 my-auto size-4 text-[#4A6158]"
                    aria-hidden="true"
                  />
                  <Input
                    id="announcements-q"
                    name="q"
                    type="search"
                    defaultValue={q}
                    placeholder="Search notices by title or keyword..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="search"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="announcements-priority"
                  className="text-sm font-semibold text-[#1C4425]"
                >
                  Priority
                </label>
                <Select
                  id="announcements-priority"
                  name="priority"
                  defaultValue={selectedPriority}
                  options={[
                    { value: "", label: "All priorities" },
                    { value: "urgent", label: "Urgent" },
                    { value: "important", label: "Important" },
                    { value: "normal", label: "Normal" },
                  ]}
                />
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  className={buttonStyles({
                    variant: "orange",
                    pill: true,
                    className:
                      "w-full !bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] px-6 sm:w-auto",
                  })}
                >
                  Filter
                </button>
                {(trimmedQ || selectedPriority) && (
                  <Link
                    href="/announcements"
                    className={buttonStyles({
                      variant: "outline",
                      pill: true,
                      className: "w-full sm:w-auto",
                    })}
                  >
                    Reset
                  </Link>
                )}
              </div>
            </form>
          </search>

          <p role="status" className="text-sm font-medium text-[#385147]">
            Showing {announcements.length}{" "}
            {announcements.length === 1 ? "announcement" : "announcements"}
            {trimmedQ ? ` matching "${q.trim()}"` : ""}.
          </p>

          {announcements.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <RevealGroup holdDelay={55}>
                {announcements.map((item) => (
                  <Card
                    key={item.id}
                    interactive
                    className="flex min-w-0 flex-col rounded-3xl border-[#1C4425]/12 bg-white transition-colors hover:border-[#D64215]/35"
                  >
                  <CardHeader className="gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          PRIORITY_BADGE_VARIANT[item.priority] ?? "neutral"
                        }
                      >
                        {item.priority.charAt(0).toUpperCase() +
                          item.priority.slice(1)}
                      </Badge>
                    </div>
                    <CardTitle className="font-display text-lg font-bold text-[#1C4425]">
                      <Link
                        href={`/announcements/${item.slug}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {item.title}
                      </Link>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="line-clamp-3 text-sm leading-relaxed text-[#385147]">
                      {item.excerpt || item.body}
                    </p>
                  </CardContent>
                  <CardFooter className="justify-between border-t border-[#1C4425]/10 pt-3">
                    <span className="text-xs font-medium text-[#4A6158]">
                      {formatDate(item.published_at ?? item.created_at)}
                    </span>
                    <Link
                      href={`/announcements/${item.slug}`}
                      className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#D64215] underline-offset-4 hover:underline"
                    >
                      <span>Read full notice</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </CardFooter>
                </Card>
              ))}
              </RevealGroup>
            </div>
          ) : (
            <EmptyState
              icon={<Megaphone className="size-5" />}
              title="No announcements match your filter"
              description="Try clearing your search terms or check back later for official updates from TPYA."
              className="rounded-3xl border-[#1C4425]/15 bg-white"
              action={
                (trimmedQ || selectedPriority) && (
                  <Link
                    href="/announcements"
                    className={buttonStyles({ variant: "outline", pill: true })}
                  >
                    View all announcements
                  </Link>
                )
              }
            />
          )}
        </div>
      </div>
    </PublicShell>
  );
}
