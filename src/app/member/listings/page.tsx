import Link from "next/link";
import { ClipboardList } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatNgn } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { BusinessListingForm } from "@/components/member/BusinessListingForm";
import { DeleteListingButton } from "@/components/member/DeleteListingButton";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";

export default async function MemberListingsPage() {
  const ctx = await requireAuth("/member/listings");
  const supabase = await createClient();

  const [{ data: myBusinesses }, { data: myListings }] = await Promise.all([
    supabase
      .from("businesses")
      .select("id, name, status")
      .eq("owner_id", ctx.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("business_listings")
      .select("*")
      .eq("owner_id", ctx.user.id)
      .order("created_at", { ascending: false }),
  ]);

  const activeBusinesses = (myBusinesses ?? []).filter(
    (b) => b.status !== "suspended",
  );
  const bizNameMap = new Map((myBusinesses ?? []).map((b) => [b.id, b.name]));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="Business Listings"
        description="Manage products and services offered by your TPYA-listed business."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Business Listings" },
        ]}
        actions={
          <Link
            href="/member/businesses"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Manage Business Profile
          </Link>
        }
      />

      {activeBusinesses.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" />}
          title="Register an eligible business first"
          description="You need an active (non-suspended) business profile before creating product or service listings."
          action={
            <Link
              href="/member/businesses"
              className={buttonStyles({ variant: "primary" })}
            >
              Go to My Business
            </Link>
          }
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Add Product or Service Listing</CardTitle>
              <CardDescription>
                Set NGN pricing or mark as price on request. Listings are reviewed before appearing publicly.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BusinessListingForm businesses={activeBusinesses} />
            </CardContent>
          </Card>

          <section aria-labelledby="my-listings-heading" className="space-y-4">
            <h2
              id="my-listings-heading"
              className="font-display text-xl font-bold text-ink"
            >
              Existing Listings ({myListings?.length ?? 0})
            </h2>

            {!myListings || myListings.length === 0 ? (
              <EmptyState
                title="No listings created yet"
                description="Use the form above to add your first product or service."
              />
            ) : (
              <div className="space-y-4">
                {myListings.map((listing) => (
                  <Card key={listing.id}>
                    <CardHeader>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="break-words">{listing.title}</CardTitle>
                          </div>
                          <CardDescription>
                            {bizNameMap.get(listing.business_id) ?? "My Business"} ·{" "}
                            {listing.price_on_request
                              ? "Price on request"
                              : formatNgn(listing.price_ngn)}
                            {" · Updated "}
                            {formatDate(listing.updated_at)}
                          </CardDescription>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="neutral">
                            {listing.availability.replaceAll("_", " ")}
                          </Badge>
                          <StatusBadge status={listing.status} />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <BusinessListingForm
                        businesses={activeBusinesses}
                        listing={listing}
                      />
                      <div className="border-t border-border pt-3">
                        <DeleteListingButton listingId={listing.id} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
