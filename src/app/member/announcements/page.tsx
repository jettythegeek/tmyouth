import Link from "next/link";
import { Megaphone, X } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  SearchFilterBar,
  buttonStyles,
} from "@/components/ui";

export default async function MemberAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ priority?: string; audience?: string; q?: string }>;
}) {
  const ctx = await requireAuth("/member/announcements");
  const params = await searchParams;
  const supabase = await createClient();

  const priorityFilter = params.priority?.trim() || "";
  const audienceFilter = params.audience?.trim() || "";
  const searchQuery = params.q?.trim() || "";

  let query = supabase
    .from("announcements")
    .select("*")
    .eq("status", "published")
    .in("audience", ["public", "members"])
    .order("published_at", { ascending: false });

  if (priorityFilter && ["normal", "important", "urgent"].includes(priorityFilter)) {
    query = query.eq("priority", priorityFilter);
  }
  if (audienceFilter && ["public", "members"].includes(audienceFilter)) {
    query = query.eq("audience", audienceFilter);
  }
  if (searchQuery) {
    query = query.or(
      `title.ilike.%${searchQuery}%,excerpt.ilike.%${searchQuery}%,body.ilike.%${searchQuery}%`,
    );
  }

  const { data: announcements } = await query;

  const hasFilters = Boolean(priorityFilter || audienceFilter || searchQuery);

  const filterSelects = [
    {
      name: "priority",
      label: "Priority",
      value: priorityFilter,
      options: [
        { value: "", label: "All Priorities" },
        { value: "urgent", label: "Urgent" },
        { value: "important", label: "Important" },
        { value: "normal", label: "Normal" },
      ],
    },
    {
      name: "audience",
      label: "Audience",
      value: audienceFilter,
      options: [
        { value: "", label: "All Audiences" },
        { value: "public", label: "Public" },
        { value: "members", label: "Members Only" },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-4 sm:space-y-6">
      <MemberPageHeader
        title="Announcements"
        description="Official TPYA notices, estate updates, and verified member circulars."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Announcements" },
        ]}
        actions={
          <SearchFilterBar
            mode="trigger-only"
            triggerClassName="sm:hidden"
            action="/member/announcements"
            title="Filter Announcements"
            searchValue={searchQuery}
            searchPlaceholder="Search notices..."
            searchLabel="Search announcements"
            selects={filterSelects}
            resetHref="/member/announcements"
            submitLabel="Apply"
          />
        }
      />

      {!ctx.isVerifiedMember && (
        <Card className="border-gold/45 bg-[#fcf8ee]">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs sm:text-sm text-ink">
              You are viewing public announcements. Members-only circulars unlock automatically once your membership is verified.
            </p>
            <Link
              href="/member/membership"
              className={buttonStyles({ variant: "outline", size: "sm", className: "shrink-0" })}
            >
              Membership Status
            </Link>
          </CardContent>
        </Card>
      )}

      <SearchFilterBar
        mode="desktop-inline"
        action="/member/announcements"
        title="Filter announcements"
        searchValue={searchQuery}
        searchPlaceholder="Search notices..."
        searchLabel="Search announcements"
        selects={filterSelects}
        resetHref="/member/announcements"
        submitLabel="Filter"
      />

      {hasFilters && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs sm:hidden">
          <span className="truncate font-medium text-[#1C4425]">
            Filtered
            {[searchQuery ? `"${searchQuery}"` : null, priorityFilter || null, audienceFilter || null]
              .filter(Boolean)
              .join(" · ")
              ? `: ${[
                  searchQuery ? `"${searchQuery}"` : null,
                  priorityFilter || null,
                  audienceFilter || null,
                ]
                  .filter(Boolean)
                  .join(" · ")}`
              : ""}
          </span>
          <Link
            href="/member/announcements"
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[#FFF1EB] px-2.5 font-semibold text-[#B5340E]"
          >
            <X className="size-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Link>
        </div>
      )}

      {!announcements || announcements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="size-6" />}
          title="No matching announcements"
          description="Try clearing your search or priority filters to view all published association notices."
        />
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {announcements.map((item) => {
            const showPriority = item.priority === "urgent" || item.priority === "important";
            const showAudience = item.audience === "members";
            return (
              <Card key={item.id} interactive className="rounded-2xl">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {showPriority && (
                      <Badge
                        variant={item.priority === "urgent" ? "danger" : "gold"}
                      >
                        {item.priority}
                      </Badge>
                    )}
                    {showAudience && <Badge variant="forest">Members Only</Badge>}
                    <span className="text-xs text-muted sm:ml-auto">
                      {formatDateTime(item.published_at ?? item.created_at)}
                    </span>
                  </div>
                  <CardTitle className="break-words pt-0.5 text-base sm:text-lg">
                    {item.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 pt-1">
                  {item.excerpt && (
                    <p className="break-words text-xs font-medium text-forest-dark sm:text-sm">
                      {item.excerpt}
                    </p>
                  )}
                  <div className="break-words whitespace-pre-line text-xs text-ink/90 leading-relaxed sm:text-sm">
                    {item.body}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
