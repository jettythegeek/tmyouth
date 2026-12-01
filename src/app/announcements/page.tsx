import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Bell, ChevronRight, Megaphone, X } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { PushNotificationManager } from "@/components/pwa/PushNotificationManager";
import {
  Badge,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  MobileSheetDialog,
  SearchFilterBar,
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

const PRIORITY_BADGE_VARIANT: Record<string, "danger" | "gold"> = {
  urgent: "danger",
  important: "gold",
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

  const hasFilters = Boolean(trimmedQ || selectedPriority);

  const prioritySelects = [
    {
      name: "priority",
      label: "Priority",
      value: selectedPriority,
      options: [
        { value: "", label: "All priorities" },
        { value: "urgent", label: "Urgent" },
        { value: "important", label: "Important" },
        { value: "normal", label: "Normal" },
      ],
    },
  ];

  return (
    <PublicShell {...shellData}>
      {/* Compact Mobile App Header / Desktop Hero */}
      <section className="relative overflow-hidden bg-[#1C4425] py-3.5 text-white sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-4 hidden h-64 w-64 rounded-full bg-[#D64215]/25 blur-3xl sm:block"
        />
        <div className="relative mx-auto max-w-6xl px-3.5 sm:px-6">
          {/* Mobile 1-Row App Top Bar */}
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <h1 className="min-w-0 truncate font-display text-xl font-extrabold tracking-tight text-white">
              Announcements
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <SearchFilterBar
                mode="trigger-only"
                triggerVariant="dark"
                action="/announcements"
                title="Search Announcements"
                searchValue={q}
                searchPlaceholder="Search notices by title or keyword..."
                searchLabel="Search announcements"
                selects={prioritySelects}
                resetHref="/announcements"
                submitLabel="Apply"
              />
              <MobileSheetDialog
                title="Push Alerts"
                triggerLabel="Manage announcement alerts"
                triggerContent={<Bell className="size-5 shrink-0" aria-hidden="true" />}
                triggerClassName="size-11 border border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-white"
              >
                <PushNotificationManager compact signedIn={Boolean(shellData.user)} />
              </MobileSheetDialog>
            </div>
          </div>

          {/* Desktop Hero */}
          <div className="hidden sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="max-w-2xl space-y-3">
              <StickerBadge
                variant="orange"
                tilt="left"
                className="bg-[#D64215] text-white"
              >
                Notice Board
              </StickerBadge>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white lg:text-4xl">
                Official Announcements
              </h1>
              <p className="text-base leading-relaxed text-white/85">
                Verified public notices, general meeting updates, and community
                bulletins across Trademore Estate, Ubani, Umuahia, Abia State.
              </p>
            </div>

            <div className="relative size-28 shrink-0 overflow-hidden rounded-3xl border-2 border-white/15 bg-[#F1F8E7] shadow-lg">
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

      <div className="bg-[#F1F8E7] py-4 sm:py-8">
        <div className="mx-auto max-w-6xl space-y-4 px-3.5 sm:space-y-6 sm:px-6">
          <div className="hidden sm:block">
            <PushNotificationManager compact signedIn={Boolean(shellData.user)} />
          </div>

          <SearchFilterBar
            mode="desktop-inline"
            action="/announcements"
            title="Filter announcements"
            searchValue={q}
            searchPlaceholder="Search notices by title or keyword..."
            searchLabel="Search announcements"
            selects={prioritySelects}
            resetHref="/announcements"
            submitLabel="Filter"
          />

          {hasFilters && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE7D8] bg-white px-3 py-2 text-xs sm:hidden">
              <span className="truncate font-medium text-[#1C4425]">
                Filtered
                {[q.trim() ? `"${q.trim()}"` : null, selectedPriority || null]
                  .filter(Boolean)
                  .join(" · ")
                  ? `: ${[q.trim() ? `"${q.trim()}"` : null, selectedPriority || null]
                      .filter(Boolean)
                      .join(" · ")}`
                  : ""}
              </span>
              <Link
                href="/announcements"
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[#FFF1EB] px-2.5 font-semibold text-[#B5340E]"
              >
                <X className="size-3.5" aria-hidden="true" />
                <span>Reset</span>
              </Link>
            </div>
          )}

          {announcements.length > 0 ? (
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
              {announcements.map((item) => {
                const badgeVariant = PRIORITY_BADGE_VARIANT[item.priority];
                return (
                  <Card
                    key={item.id}
                    interactive
                    className="tpya-stretched-card group flex min-w-0 flex-col justify-between rounded-2xl border-[#1C4425]/12 bg-white transition-colors hover:border-[#D64215]/35"
                  >
                    <div>
                      <CardHeader className="gap-2 pb-0">
                        {badgeVariant && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={badgeVariant}>
                              {item.priority.charAt(0).toUpperCase() +
                                item.priority.slice(1)}
                            </Badge>
                          </div>
                        )}
                        <CardTitle className="font-display text-base font-bold text-[#1C4425] sm:text-lg">
                          <Link
                            href={`/announcements/${item.slug}`}
                            className="card-link underline-offset-4 hover:underline"
                          >
                            {item.title}
                          </Link>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-2 pb-3">
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#385147] sm:text-sm">
                          {item.excerpt || item.body}
                        </p>
                      </CardContent>
                    </div>
                    <CardFooter className="justify-between border-t border-[#1C4425]/10 pt-2.5 pb-3">
                      <span className="text-xs font-medium text-[#4A6158]">
                        {formatDate(item.published_at ?? item.created_at)}
                      </span>
                      <ChevronRight
                        className="size-4 text-[#D64215] transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Megaphone className="size-5" />}
              title="No announcements match your filter"
              description="Try clearing your search terms or check back later for official updates from TPYA."
              className="rounded-3xl border-[#1C4425]/15 bg-white"
              action={
                hasFilters && (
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
