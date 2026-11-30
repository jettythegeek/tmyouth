import Link from "next/link";
import { MessageSquare, Star } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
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
  buttonStyles,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { deleteReviewAction, moderateReviewAction } from "./actions";

const STATUS_TABS = [
  { key: "pending_review", label: "Pending Review" },
  { key: "published", label: "Published" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
] as const;

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasPermission(ctx.permissions, "marketplace.moderate")) {
    return (
      <AccessDeniedPanel
        requiredPermission="marketplace.moderate"
        description="Moderating business reviews requires the marketplace.moderate permission."
      />
    );
  }

  const activeStatus = getSearchParamValue(sp.status, "pending_review");
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  let query = supabase
    .from("business_reviews")
    .select("*")
    .order("created_at", { ascending: false });

  if (activeStatus !== "all") {
    query = query.eq("status", activeStatus);
  }

  const [{ data: reviews, error }, { data: businesses }] = await Promise.all([
    query,
    supabase.from("businesses").select("id, name, slug"),
  ]);

  const reviewerIds = Array.from(
    new Set(
      (reviews ?? [])
        .map((r) => r.reviewer_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const { data: reviewers } =
    reviewerIds.length > 0
      ? await supabase
          .from("member_profiles")
          .select("id, full_name")
          .in("id", reviewerIds)
      : { data: [] };

  const bizMap = new Map((businesses ?? []).map((b) => [b.id, b]));
  const reviewerMap = new Map(
    (reviewers ?? []).map((p) => [p.id, p.full_name]),
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Business Reviews Moderation"
        description="Approve constructive community feedback or reject abusive/spam reviews before public display."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Reviews" },
        ]}
        badges={<Badge variant="neutral">{reviews?.length ?? 0} reviews</Badge>}
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <nav
        aria-label="Review status filter"
        className="flex-wrap-balance flex gap-2"
      >
        {STATUS_TABS.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin/reviews?status=${tab.key}`}
            className={buttonStyles({
              variant: activeStatus === tab.key ? "primary" : "outline",
              size: "sm",
            })}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {!reviews || reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="size-6" />}
          title="No reviews in this queue"
          description="No business reviews match the selected filter."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <Card key={rev.id}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="break-words text-base">
                      {bizMap.get(rev.business_id)?.name ??
                        "Marketplace Business"}
                    </CardTitle>
                    <StatusBadge status={rev.status} />
                    <Badge variant="gold">
                      <Star className="size-3" aria-hidden="true" />
                      <span>{rev.rating} / 5</span>
                    </Badge>
                  </div>
                  <CardDescription>
                    Reviewer:{" "}
                    {rev.reviewer_id ? (
                      <Link
                        href={`/admin/members/${rev.reviewer_id}`}
                        className="font-semibold text-forest hover:underline"
                      >
                        {reviewerMap.get(rev.reviewer_id) || "Member"}
                      </Link>
                    ) : (
                      "Member"
                    )}{" "}
                    · Submitted {formatDateTime(rev.created_at)}
                  </CardDescription>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {rev.status !== "published" && (
                    <form action={moderateReviewAction} className="shrink-0">
                      <input type="hidden" name="id" value={rev.id} />
                      <input
                        type="hidden"
                        name="next_status"
                        value="published"
                      />
                      <ActionSubmitButton
                        variant="primary"
                        size="sm"
                        className="w-full sm:w-auto"
                      >
                        Approve &amp; Publish
                      </ActionSubmitButton>
                    </form>
                  )}
                  <form action={deleteReviewAction} className="shrink-0">
                    <input type="hidden" name="id" value={rev.id} />
                    <ActionSubmitButton
                      variant="danger"
                      size="sm"
                      confirmMessage="Permanently delete this business review?"
                    >
                      Delete
                    </ActionSubmitButton>
                  </form>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <p className="text-sm text-ink break-words">{rev.comment}</p>
                {rev.moderation_note && (
                  <p className="text-xs text-muted break-words">
                    <strong>Moderation Note:</strong> {rev.moderation_note}
                  </p>
                )}

                {rev.status !== "rejected" && (
                  <form
                    action={moderateReviewAction}
                    className="flex flex-col gap-3 rounded-xl border border-[#f5b8b8] bg-[#fff5f5] p-3.5 sm:flex-row sm:items-end"
                  >
                    <input type="hidden" name="id" value={rev.id} />
                    <input type="hidden" name="next_status" value="rejected" />
                    <FormField
                      id={`note-rev-${rev.id}`}
                      label="Reject Review (Mandatory Note)"
                      required
                      className="flex-1"
                    >
                      <Input
                        name="moderation_note"
                        required
                        placeholder="Reason for rejecting this review..."
                      />
                    </FormField>
                    <ActionSubmitButton
                      variant="danger"
                      size="sm"
                      className="w-full shrink-0 sm:w-auto"
                    >
                      Reject Review
                    </ActionSubmitButton>
                  </form>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
