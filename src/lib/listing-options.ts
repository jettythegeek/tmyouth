import { BUSINESS_CATEGORY_LABELS, formatNgn } from "./format";

export const LISTING_TYPE_VALUES = ["product", "service"] as const;
export type ListingType = (typeof LISTING_TYPE_VALUES)[number];

export const FULFILLMENT_OPTION_VALUES = ["delivery", "pickup"] as const;
export type FulfillmentOption = (typeof FULFILLMENT_OPTION_VALUES)[number];

export const PAYMENT_METHOD_VALUES = ["cash", "transfer", "pos"] as const;
export type PaymentMethod = (typeof PAYMENT_METHOD_VALUES)[number];

export const SERVICE_LOCATION_MODE_VALUES = [
  "home_visit",
  "in_shop",
  "both",
  "remote",
] as const;
export type ServiceLocationMode = (typeof SERVICE_LOCATION_MODE_VALUES)[number];

export const PRICING_UNIT_VALUES = [
  "fixed",
  "starting_from",
  "per_hour",
  "per_session",
  "per_day",
  "per_project",
  "per_item",
] as const;
export type PricingUnit = (typeof PRICING_UNIT_VALUES)[number];

export const ITEM_CONDITION_VALUES = [
  "new",
  "pre_owned",
  "handmade",
  "fresh",
] as const;
export type ItemCondition = (typeof ITEM_CONDITION_VALUES)[number];

export const PRODUCT_CATEGORY_LABELS: Record<string, string> = {
  fashion_apparel: "Fashion & Apparel",
  food_drinks: "Food, Snacks & Catering",
  groceries_provisions: "Groceries & Provisions",
  beauty_skincare: "Beauty, Hair & Skincare",
  electronics_gadgets: "Electronics & Gadgets",
  home_kitchen: "Home, Furniture & Kitchen",
  health_wellness: "Health & Wellness",
  books_stationery: "Books & Stationery",
  baby_kids: "Baby & Kids",
  crafts_gifts: "Crafts, Art & Gifts",
  other_product: "Other Product",
};

export const SERVICE_CATEGORY_LABELS: Record<string, string> = {
  home_repairs_artisans: "Home Repairs & Artisans",
  cleaning_laundry: "Cleaning & Laundry",
  beauty_grooming: "Beauty, Barbing & Salon",
  catering_events: "Catering, Baking & Events",
  tailoring_fashion: "Tailoring & Alterations",
  tech_digital: "Tech, Repairs & Digital Services",
  tutoring_coaching: "Tutoring, Lessons & Coaching",
  fitness_wellness: "Fitness & Wellness",
  logistics_errands: "Delivery, Logistics & Errands",
  photography_media: "Photography, Video & Media",
  professional_consulting: "Professional & Business Services",
  other_service: "Other Service",
};

export const ALL_LISTING_CATEGORY_LABELS: Record<string, string> = {
  ...PRODUCT_CATEGORY_LABELS,
  ...SERVICE_CATEGORY_LABELS,
};

export const FULFILLMENT_OPTION_META: Record<
  FulfillmentOption,
  { label: string; description: string }
> = {
  delivery: {
    label: "Delivery",
    description: "Delivered to customer within estate / agreed area",
  },
  pickup: {
    label: "Pickup",
    description: "Customer collects directly from you",
  },
};

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { label: string; shortLabel: string; description: string }
> = {
  cash: {
    label: "Cash",
    shortLabel: "Cash",
    description: "Physical cash on delivery, pickup, or completion",
  },
  transfer: {
    label: "Bank Transfer",
    shortLabel: "Transfer",
    description: "Instant Nigerian bank transfer",
  },
  pos: {
    label: "POS / Card",
    shortLabel: "POS",
    description: "Debit/credit card via POS terminal",
  },
};

export const SERVICE_LOCATION_META: Record<
  ServiceLocationMode,
  { label: string; shortLabel: string; description: string }
> = {
  home_visit: {
    label: "Home Visit (We come to you)",
    shortLabel: "Home Visit",
    description: "Provider travels to the customer's home or premises",
  },
  in_shop: {
    label: "Customer Visits My Location",
    shortLabel: "Visit Provider",
    description: "Customer comes to your shop, studio, or workspace",
  },
  both: {
    label: "Home Visit or My Location",
    shortLabel: "Home Visit or In-Shop",
    description: "Flexible — home service or customer walk-in",
  },
  remote: {
    label: "Online / Remote",
    shortLabel: "Online / Remote",
    description: "Delivered digitally via phone, video, or online",
  },
};

export const PRICING_UNIT_META: Record<
  PricingUnit,
  { label: string; prefix?: string; suffix?: string }
> = {
  fixed: { label: "Fixed Price" },
  starting_from: { label: "Starting From", prefix: "From " },
  per_hour: { label: "Per Hour", suffix: " / hr" },
  per_session: { label: "Per Session", suffix: " / session" },
  per_day: { label: "Per Day", suffix: " / day" },
  per_project: { label: "Per Project", suffix: " / project" },
  per_item: { label: "Per Item / Unit", suffix: " / item" },
};

export const ITEM_CONDITION_LABELS: Record<ItemCondition, string> = {
  new: "Brand New",
  pre_owned: "Pre-Owned / Gently Used",
  handmade: "Handmade / Custom",
  fresh: "Freshly Prepared",
};

export const SERVICE_DURATION_PRESETS = [
  "30 mins",
  "1 hour",
  "2–3 hours",
  "Same day",
  "1–2 days",
  "3–5 days",
  "1 week",
] as const;

export function getListingCategoryLabel(
  category: string | null | undefined,
): string | null {
  const trimmed = category?.trim();
  if (!trimmed) return null;
  return (
    ALL_LISTING_CATEGORY_LABELS[trimmed] ??
    BUSINESS_CATEGORY_LABELS[trimmed] ??
    trimmed
  );
}

export function formatListingPrice(params: {
  price_ngn: number | null;
  price_on_request: boolean;
  pricing_unit?: string | null;
}): string {
  if (params.price_on_request || params.price_ngn === null) {
    return "Price on request";
  }
  const base = formatNgn(params.price_ngn);
  if (base === "Price on request") return base;

  const unit = params.pricing_unit as PricingUnit | undefined;
  const meta = unit ? PRICING_UNIT_META[unit] : undefined;
  if (!meta) return base;

  return `${meta.prefix ?? ""}${base}${meta.suffix ?? ""}`;
}

export function getListingAvailabilityMeta(
  availability: string,
  listingType?: string | null,
): {
  label: string;
  variant: "success" | "warning" | "danger" | "info" | "neutral";
} {
  const isService = listingType === "service";

  switch (availability) {
    case "available":
      return {
        label: isService ? "Accepting Bookings" : "Available",
        variant: "success",
      };
    case "limited":
      return {
        label: isService ? "Limited Slots" : "Limited Stock",
        variant: "warning",
      };
    case "by_order":
      return {
        label: isService ? "By Appointment" : "Made to Order",
        variant: "info",
      };
    case "out_of_stock":
      return {
        label: isService ? "Unavailable" : "Out of Stock",
        variant: "danger",
      };
    default:
      return { label: availability, variant: "neutral" };
  }
}

export function getPaymentMethodDisplayItems(
  methods: string[] | null | undefined,
): Array<{ key: PaymentMethod; label: string }> {
  const unique = Array.from(
    new Set(
      (methods ?? []).filter((m): m is PaymentMethod =>
        (PAYMENT_METHOD_VALUES as readonly string[]).includes(m),
      ),
    ),
  );

  if (unique.length === 0) return [];
  if (unique.length === 1 && unique[0] === "cash") {
    return [{ key: "cash", label: "Cash Only" }];
  }

  return unique.map((key) => ({
    key,
    label: PAYMENT_METHOD_META[key].label,
  }));
}
