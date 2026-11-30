import Link from "next/link";
import { Megaphone } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { RevealGroup } from "@/components/animate-ui";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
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

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="Announcements"
        description="Official TPYA notices, estate updates, and verified member circulars."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Announcements" },
        ]}
      />

      {!ctx.isVerifiedMember && (
        <Card className="border-gold/45 bg-[#fcf8ee]">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink">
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

      {/* Filter Bar */}
      <form
        method="get"
        className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-4"
      >
        <Input
          name="q"
          defaultValue={searchQuery}
          placeholder="Search notices..."
          aria-label="Search announcements"
          className="sm:col-span-2"
        />
        <Select
          name="priority"
          defaultValue={priorityFilter}
          aria-label="Filter by priority"
          options={[
            { value: "", label: "All Priorities" },
            { value: "urgent", label: "Urgent" },
            { value: "important", label: "Important" },
            { value: "normal", label: "Normal" },
          ]}
        />
        <Select
          name="audience"
          defaultValue={audienceFilter}
          aria-label="Filter by audience"
          options={[
            { value: "", label: "All Audiences" },
            { value: "public", label: "Public" },
            { value: "members", label: "Members Only" },
          ]}
        />
        <div className="flex flex-col gap-2.5 sm:col-span-4 sm:flex-row sm:flex-wrap sm:items-center">
          <Button type="submit" size="sm" className="w-full sm:w-auto">
            Apply Filters
          </Button>
          {(priorityFilter || audienceFilter || searchQuery) && (
            <Link
              href="/member/announcements"
              className={buttonStyles({
                variant: "ghost",
                size: "sm",
                className: "w-full sm:w-auto",
              })}
            >
              Reset
            </Link>
          )}
        </div>
      </form>

      {!announcements || announcements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="size-6" />}
          title="No matching announcements"
          description="Try clearing your search or priority filters to view all published association notices."
        />
      ) : (
        <div className="space-y-4">
          <RevealGroup holdDelay={50}>
            {announcements.map((item) => (
              <Card key={item.id} interactive>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      item.priority === "urgent"
                        ? "danger"
                        : item.priority === "important"
                          ? "gold"
                          : "neutral"
                    }
                  >
                    {item.priority}
                  </Badge>
                  <Badge variant={item.audience === "members" ? "forest" : "neutral"}>
                    {item.audience === "members" ? "Members Only" : "Public"}
                  </Badge>
                  <span className="text-xs text-muted sm:ml-auto">
                    {formatDateTime(item.published_at ?? item.created_at)}
                  </span>
                </div>
                <CardTitle className="break-words pt-1">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {item.excerpt && (
                  <p className="break-words text-sm font-medium text-forest-dark">
                    {item.excerpt}
                  </p>
                )}
                <div className="break-words whitespace-pre-line text-sm text-ink/90 leading-relaxed">
                  {item.body}
                </div>
              </CardContent>
            </Card>
          ))}
          </RevealGroup>
        </div>
      )}
    </div>
  );
}
