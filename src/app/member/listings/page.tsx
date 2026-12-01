import Link from "next/link";
import { ClipboardList, Package, Wrench } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import {
  formatListingPrice,
  getListingAvailabilityMeta,
  getListingCategoryLabel,
} from "@/lib/listing-options";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { BusinessListingForm } from "@/components/member/BusinessListingForm";
import { DeleteListingButton } from "@/components/member/DeleteListingButton";
import { ListingMetaBadges } from "@/components/marketplace/ListingMetaBadges";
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
                Upload pictures, choose a category, set NGN pricing, and specify delivery/pickup or service details plus accepted payment methods.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BusinessListingForm
                userId={ctx.user.id}
                businesses={activeBusinesses}
              />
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
                {myListings.map((listing) => {
                  const isService = listing.listing_type === "service";
                  const availMeta = getListingAvailabilityMeta(
                    listing.availability,
                    listing.listing_type,
                  );
                  const categoryLabel = getListingCategoryLabel(
                    listing.category,
                  );
                  return (
                    <Card key={listing.id}>
                      <CardHeader className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            {listing.images[0] && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={listing.images[0]}
                                alt={listing.title}
                                className="size-14 shrink-0 rounded-xl border border-border object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant={isService ? "info" : "forest"}>
                                  {isService ? (
                                    <Wrench
                                      className="size-3 shrink-0"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Package
                                      className="size-3 shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span>{isService ? "Service" : "Product"}</span>
                                </Badge>
                                {categoryLabel && (
                                  <Badge variant="neutral">{categoryLabel}</Badge>
                                )}
                              </div>
                              <CardTitle className="break-words">
                                {listing.title}
                              </CardTitle>
                              <CardDescription>
                                {bizNameMap.get(listing.business_id) ??
                                  "My Business"}{" "}
                                · {formatListingPrice(listing)} · Updated{" "}
                                {formatDate(listing.updated_at)}
                              </CardDescription>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={availMeta.variant}>
                              {availMeta.label}
                            </Badge>
                            <StatusBadge status={listing.status} />
                          </div>
                        </div>
                        <ListingMetaBadges item={listing} variant="compact" />
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <BusinessListingForm
                          userId={ctx.user.id}
                          businesses={activeBusinesses}
                          listing={listing}
                        />
                        <div className="border-t border-border pt-3">
                          <DeleteListingButton listingId={listing.id} />
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
