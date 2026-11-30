import Link from "next/link";
import { ShieldAlert, Store } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS_CATEGORY_LABELS, formatDate } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { BusinessProfileForm } from "@/components/member/BusinessProfileForm";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatusBadge,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";

export default async function MemberBusinessesPage() {
  const ctx = await requireAuth("/member/businesses");
  const supabase = await createClient();

  const { data: myBusinesses } = await supabase
    .from("businesses")
    .select("*")
    .eq("owner_id", ctx.user.id)
    .order("created_at", { ascending: false });

  const canCreate =
    ctx.isVerifiedMember || ctx.permissions.includes("marketplace.moderate");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="My Business"
        description="Register and manage your youth-owned business profile in the TPYA Estate Marketplace."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "My Business" },
        ]}
        actions={
          <Link
            href="/member/listings"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Manage Listings
          </Link>
        }
      />

      {!canCreate && (
        <Card className="border-gold/55 bg-[#fcf8ee]">
          <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <ShieldAlert className="size-5 shrink-0 text-[#6d4e0e]" aria-hidden="true" />
                <StatusBadge status={ctx.profile?.membership_status ?? "visitor"} />
              </div>
              <h2 className="font-display text-lg font-bold text-ink">
                Verified Membership Required to Register a Business
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Only verified TPYA members can create and submit businesses to the Trademore Estate Youth Marketplace.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap md:shrink-0">
              <Link
                href="/member/membership"
                className={buttonStyles({
                  variant: "primary",
                  size: "sm",
                  className: "w-full sm:w-auto",
                })}
              >
                Check Membership
              </Link>
              <Link
                href="/join"
                className={buttonStyles({
                  variant: "outline",
                  size: "sm",
                  className: "w-full sm:w-auto",
                })}
              >
                Apply at /join
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Existing Businesses */}
      {myBusinesses && myBusinesses.length > 0 && (
        <div className="space-y-5">
          {myBusinesses.map((biz) => (
            <Card key={biz.id}>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <Store className="mt-0.5 size-5 shrink-0 text-forest" aria-hidden="true" />
                    <CardTitle className="min-w-0 break-words">{biz.name}</CardTitle>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">
                      {BUSINESS_CATEGORY_LABELS[biz.category] ?? biz.category}
                    </Badge>
                    <StatusBadge status={biz.status} />
                  </div>
                </div>
                <CardDescription>
                  Created {formatDate(biz.created_at)}
                  {biz.published_at ? ` · Published ${formatDate(biz.published_at)}` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {biz.suspension_reason && (
                  <ToastBanner
                    variant="error"
                    title={
                      biz.status === "suspended"
                        ? "Business Suspended"
                        : "Moderation Note / Rejection Reason"
                    }
                    message={biz.suspension_reason}
                  />
                )}

                <BusinessProfileForm business={biz} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Register New Business */}
      {canCreate && (
        <Card>
          <CardHeader>
            <CardTitle>
              {myBusinesses && myBusinesses.length > 0
                ? "Register Another Business"
                : "Register Your Business"}
            </CardTitle>
            <CardDescription>
              Submit your business profile for moderation before publishing to residents and visitors.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BusinessProfileForm />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
