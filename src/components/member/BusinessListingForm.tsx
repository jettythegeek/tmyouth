"use client";

import * as React from "react";
import { useActionState } from "react";
import {
  Banknote,
  Check,
  CreditCard,
  Globe,
  Home,
  Landmark,
  MapPin,
  Package,
  Save,
  Send,
  Store,
  Truck,
  Wrench,
} from "@/components/icons";
import { saveBusinessListingAction } from "@/app/member/listings/actions";
import {
  FULFILLMENT_OPTION_META,
  FULFILLMENT_OPTION_VALUES,
  ITEM_CONDITION_LABELS,
  PAYMENT_METHOD_META,
  PAYMENT_METHOD_VALUES,
  PRICING_UNIT_META,
  PRODUCT_CATEGORY_LABELS,
  SERVICE_CATEGORY_LABELS,
  SERVICE_DURATION_PRESETS,
  SERVICE_LOCATION_META,
  SERVICE_LOCATION_MODE_VALUES,
  getListingCategoryLabel,
  type FulfillmentOption,
  type ListingType,
  type PaymentMethod,
  type PricingUnit,
  type ServiceLocationMode,
} from "@/lib/listing-options";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { ListingImageUpload } from "./ListingImageUpload";
import { Button, FormField, Input, Select, Textarea } from "@/components/ui";

export interface BusinessOption {
  id: string;
  name: string;
  status: string;
}

export interface BusinessListingFormProps {
  userId: string;
  businesses: BusinessOption[];
  listing?: {
    id: string;
    business_id: string;
    listing_type: string;
    title: string;
    description: string | null;
    images: string[];
    price_ngn: number | null;
    price_on_request: boolean;
    pricing_unit: string;
    availability: string;
    category: string | null;
    fulfillment_options: string[];
    payment_methods: string[];
    delivery_note: string | null;
    item_condition: string | null;
    duration_estimate: string | null;
    service_location_mode: string | null;
    booking_required: boolean;
    service_schedule: string | null;
    additional_notes: string | null;
    status: string;
  };
}

export function BusinessListingForm({
  userId,
  businesses,
  listing,
}: BusinessListingFormProps) {
  const [state, formAction, isPending] = useActionState(
    saveBusinessListingAction,
    INITIAL_ACTION_STATE,
  );

  const idSuffix = listing?.id ?? "new";

  const initialType: ListingType =
    listing?.listing_type === "service" ? "service" : "product";
  const [listingType, setListingType] = React.useState<ListingType>(initialType);

  const [priceOnRequest, setPriceOnRequest] = React.useState(
    listing?.price_on_request ?? false,
  );

  const [category, setCategory] = React.useState(listing?.category ?? "");

  const [fulfillmentOptions, setFulfillmentOptions] = React.useState<
    FulfillmentOption[]
  >(() => {
    const valid = (listing?.fulfillment_options ?? []).filter(
      (opt): opt is FulfillmentOption =>
        (FULFILLMENT_OPTION_VALUES as readonly string[]).includes(opt),
    );
    return valid;
  });

  const [paymentMethods, setPaymentMethods] = React.useState<PaymentMethod[]>(
    () => {
      const valid = (listing?.payment_methods ?? []).filter(
        (m): m is PaymentMethod =>
          (PAYMENT_METHOD_VALUES as readonly string[]).includes(m),
      );
      return valid;
    },
  );

  const [serviceLocationMode, setServiceLocationMode] = React.useState<
    ServiceLocationMode | ""
  >(() => {
    const raw = listing?.service_location_mode ?? "";
    return (SERVICE_LOCATION_MODE_VALUES as readonly string[]).includes(raw)
      ? (raw as ServiceLocationMode)
      : "";
  });

  const [durationEstimate, setDurationEstimate] = React.useState(
    listing?.duration_estimate ?? "",
  );

  const [isUploadingImages, setIsUploadingImages] = React.useState(false);

  const isSuspended = listing?.status === "suspended";
  const isService = listingType === "service";

  const categoryEntries = Object.entries(
    isService ? SERVICE_CATEGORY_LABELS : PRODUCT_CATEGORY_LABELS,
  );
  const categoryOptions = React.useMemo(() => {
    const base = categoryEntries.map(([value, label]) => ({ value, label }));
    if (
      category &&
      !base.some((opt) => opt.value === category)
    ) {
      base.unshift({
        value: category,
        label: getListingCategoryLabel(category) ?? category,
      });
    }
    return base;
  }, [categoryEntries, category]);

  const pricingUnitOptions = React.useMemo(() => {
    const allowed: PricingUnit[] = isService
      ? [
          "fixed",
          "starting_from",
          "per_hour",
          "per_session",
          "per_day",
          "per_project",
        ]
      : ["fixed", "starting_from", "per_item"];
    return allowed.map((key) => ({
      value: key,
      label: PRICING_UNIT_META[key].label,
    }));
  }, [isService]);

  const toggleFulfillment = (option: FulfillmentOption) => {
    if (isSuspended) return;
    setFulfillmentOptions((prev) =>
      prev.includes(option)
        ? prev.filter((item) => item !== option)
        : [...prev, option],
    );
  };

  const togglePaymentMethod = (method: PaymentMethod) => {
    if (isSuspended) return;
    setPaymentMethods((prev) =>
      prev.includes(method)
        ? prev.filter((item) => item !== method)
        : [...prev, method],
    );
  };

  const handleTypeSwitch = (nextType: ListingType) => {
    if (isSuspended || nextType === listingType) return;
    setListingType(nextType);
    const nextCategoryMap =
      nextType === "service"
        ? SERVICE_CATEGORY_LABELS
        : PRODUCT_CATEGORY_LABELS;
    if (category && !(category in nextCategoryMap)) {
      setCategory("");
    }
  };

  const isCashOnly =
    paymentMethods.length === 1 && paymentMethods[0] === "cash";

  return (
    <form action={formAction} className="space-y-5">
      {listing && <input type="hidden" name="listing_id" value={listing.id} />}
      <input type="hidden" name="listing_type" value={listingType} />
      <ActionFeedback state={state} />

      {/* Product vs Service Switcher */}
      <fieldset disabled={isSuspended} className="space-y-2">
        <legend className="text-sm font-semibold text-ink">
          What are you adding? <span className="text-[#b42318]">*</span>
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleTypeSwitch("product")}
            aria-pressed={!isService}
            className={[
              "flex min-h-12 items-center justify-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
              !isService
                ? "border-forest bg-soft text-forest shadow-xs ring-1 ring-forest/25"
                : "border-border bg-surface text-muted hover:bg-canvas hover:text-ink",
            ].join(" ")}
          >
            <Package className="size-4 shrink-0" aria-hidden="true" />
            <span>Product</span>
          </button>

          <button
            type="button"
            onClick={() => handleTypeSwitch("service")}
            aria-pressed={isService}
            className={[
              "flex min-h-12 items-center justify-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
              isService
                ? "border-forest bg-soft text-forest shadow-xs ring-1 ring-forest/25"
                : "border-border bg-surface text-muted hover:bg-canvas hover:text-ink",
            ].join(" ")}
          >
            <Wrench className="size-4 shrink-0" aria-hidden="true" />
            <span>Service</span>
          </button>
        </div>
      </fieldset>

      {/* Core Info */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`listing_biz_${idSuffix}`}
          label="Business"
          required
          error={state.fieldErrors?.business_id?.[0]}
        >
          <Select
            name="business_id"
            defaultValue={listing?.business_id ?? businesses[0]?.id ?? ""}
            required
            disabled={isSuspended}
            options={businesses.map((biz) => ({
              value: biz.id,
              label: `${biz.name} (${biz.status.replaceAll("_", " ")})`,
            }))}
          />
        </FormField>

        <FormField
          id={`listing_title_${idSuffix}`}
          label={isService ? "Service Name" : "Product Name"}
          required
          error={state.fieldErrors?.title?.[0]}
        >
          <Input
            name="title"
            defaultValue={listing?.title ?? ""}
            required
            disabled={isSuspended}
            placeholder={
              isService
                ? "e.g., Home AC Servicing & Gas Refill"
                : "e.g., Bespoke Ankara Two-Piece"
            }
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`listing_cat_${idSuffix}`}
          label="Category"
          required
          error={state.fieldErrors?.category?.[0]}
        >
          <Select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            disabled={isSuspended}
            placeholder={
              isService ? "Select service category..." : "Select product category..."
            }
            options={categoryOptions}
          />
        </FormField>

        <FormField
          id={`listing_avail_${idSuffix}`}
          label="Availability"
          error={state.fieldErrors?.availability?.[0]}
        >
          <Select
            name="availability"
            defaultValue={listing?.availability ?? "available"}
            disabled={isSuspended}
            options={
              isService
                ? [
                    { value: "available", label: "Accepting Bookings" },
                    { value: "limited", label: "Limited Slots" },
                    { value: "by_order", label: "By Appointment" },
                    { value: "out_of_stock", label: "Currently Unavailable" },
                  ]
                : [
                    { value: "available", label: "Available" },
                    { value: "limited", label: "Limited Stock" },
                    { value: "by_order", label: "Made to Order" },
                    { value: "out_of_stock", label: "Out of Stock" },
                  ]
            }
          />
        </FormField>
      </div>

      <FormField
        id={`listing_desc_${idSuffix}`}
        label="Brief Description"
        required
        error={state.fieldErrors?.description?.[0]}
      >
        <Textarea
          name="description"
          defaultValue={listing?.description ?? ""}
          required
          disabled={isSuspended}
          rows={3}
          placeholder={
            isService
              ? "Briefly explain what this service covers, tools/materials included, and expected result..."
              : "Briefly describe size, colour, pack quantity, materials, or key product features..."
          }
        />
      </FormField>

      {/* Picture Upload */}
      <ListingImageUpload
        idPrefix={`listing_${idSuffix}`}
        userId={userId}
        initialImages={listing?.images ?? []}
        disabled={isSuspended}
        label={isService ? "Service Photo(s) / Sample Work" : "Product Picture(s)"}
        hint="Upload up to 4 clear photos (JPEG, PNG, WebP, or GIF, max 5 MB each)."
        error={state.fieldErrors?.images?.[0]}
        onUploadingChange={setIsUploadingImages}
      />

      {/* Price / Amount */}
      <div className="space-y-3 rounded-2xl border border-border bg-canvas/70 p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id={`listing_price_${idSuffix}`}
            label={isService ? "Service Amount (NGN)" : "Price (NGN)"}
            required={!priceOnRequest}
            error={state.fieldErrors?.price_ngn?.[0]}
          >
            <Input
              name="price_ngn"
              type="number"
              min={0}
              step="100"
              defaultValue={listing?.price_ngn ?? ""}
              required={!priceOnRequest}
              disabled={isSuspended || priceOnRequest}
              placeholder={isService ? "e.g., 10000" : "e.g., 15000"}
            />
          </FormField>

          <FormField
            id={`listing_pricing_unit_${idSuffix}`}
            label="Pricing Rate"
            error={state.fieldErrors?.pricing_unit?.[0]}
          >
            <Select
              name="pricing_unit"
              defaultValue={listing?.pricing_unit ?? "fixed"}
              disabled={isSuspended || priceOnRequest}
              options={pricingUnitOptions}
            />
          </FormField>
        </div>

        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink">
          <input
            type="checkbox"
            name="price_on_request"
            checked={priceOnRequest}
            onChange={(e) => setPriceOnRequest(e.target.checked)}
            disabled={isSuspended}
            className="size-4 shrink-0 accent-forest"
          />
          <span>Price on request (hide fixed NGN amount)</span>
        </label>
      </div>

      {/* Product-Specific Details: Delivery / Pickup & Condition */}
      {!isService && (
        <div className="space-y-4 rounded-2xl border border-border bg-canvas/70 p-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">
              Delivery or Pickup <span className="text-[#b42318]">*</span>
            </p>
            <p className="text-xs text-muted">
              Select one or both options for how buyers can receive this product.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FULFILLMENT_OPTION_VALUES.map((opt) => {
                const selected = fulfillmentOptions.includes(opt);
                const meta = FULFILLMENT_OPTION_META[opt];
                return (
                  <label
                    key={opt}
                    className={[
                      "flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                      selected
                        ? "border-forest bg-soft text-ink ring-1 ring-forest/25"
                        : "border-border bg-surface text-ink hover:bg-canvas",
                      isSuspended ? "pointer-events-none opacity-60" : "",
                    ].join(" ")}
                  >
                    <input
                      type="checkbox"
                      name="fulfillment_options"
                      value={opt}
                      checked={selected}
                      onChange={() => toggleFulfillment(opt)}
                      disabled={isSuspended}
                      className="sr-only"
                    />
                    <span
                      className={[
                        "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg border",
                        selected
                          ? "border-forest bg-forest text-white"
                          : "border-border bg-canvas text-forest",
                      ].join(" ")}
                    >
                      {opt === "delivery" ? (
                        <Truck className="size-4" aria-hidden="true" />
                      ) : (
                        <Store className="size-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                        <span>{meta.label}</span>
                        {selected && (
                          <Check
                            className="size-4 shrink-0 text-forest"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="block text-xs text-muted">
                        {meta.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {state.fieldErrors?.fulfillment_options?.[0] && (
              <p role="alert" className="text-sm font-medium text-[#b42318]">
                {state.fieldErrors.fulfillment_options[0]}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id={`listing_condition_${idSuffix}`}
              label="Item Condition (Optional)"
              error={state.fieldErrors?.item_condition?.[0]}
            >
              <Select
                name="item_condition"
                defaultValue={listing?.item_condition ?? ""}
                disabled={isSuspended}
                placeholder="Not specified"
                options={Object.entries(ITEM_CONDITION_LABELS).map(
                  ([value, label]) => ({ value, label }),
                )}
              />
            </FormField>

            <FormField
              id={`listing_delivery_note_${idSuffix}`}
              label="Delivery Fee / Pickup Note (Optional)"
              error={state.fieldErrors?.delivery_note?.[0]}
            >
              <Input
                name="delivery_note"
                defaultValue={listing?.delivery_note ?? ""}
                disabled={isSuspended}
                placeholder="e.g., Free delivery within Trademore Estate"
              />
            </FormField>
          </div>
        </div>
      )}

      {/* Service-Specific Details: Duration, Home Visit vs Come-to-Me, Schedule & Notes */}
      {isService && (
        <div className="space-y-4 rounded-2xl border border-border bg-canvas/70 p-4">
          <div className="space-y-2">
            <FormField
              id={`listing_duration_${idSuffix}`}
              label="How Long It Takes to Deliver"
              required
              hint="Specify the typical turnaround time or session duration."
              error={state.fieldErrors?.duration_estimate?.[0]}
            >
              <Input
                name="duration_estimate"
                value={durationEstimate}
                onChange={(e) => setDurationEstimate(e.target.value)}
                required
                disabled={isSuspended}
                placeholder="e.g., 1–2 hours, Same day, or 3 business days"
              />
            </FormField>
            <div className="flex flex-wrap gap-1.5">
              {SERVICE_DURATION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isSuspended}
                  onClick={() => setDurationEstimate(preset)}
                  className={[
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    durationEstimate === preset
                      ? "border-forest bg-forest text-white"
                      : "border-border bg-surface text-ink hover:bg-soft",
                  ].join(" ")}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">
              Where Is This Service Delivered?{" "}
              <span className="text-[#b42318]">*</span>
            </p>
            <p className="text-xs text-muted">
              Let customers know if you visit their home, they come to you, or both.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SERVICE_LOCATION_MODE_VALUES.map((mode) => {
                const selected = serviceLocationMode === mode;
                const meta = SERVICE_LOCATION_META[mode];
                return (
                  <label
                    key={mode}
                    className={[
                      "flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                      selected
                        ? "border-forest bg-soft text-ink ring-1 ring-forest/25"
                        : "border-border bg-surface text-ink hover:bg-canvas",
                      isSuspended ? "pointer-events-none opacity-60" : "",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="service_location_mode"
                      value={mode}
                      checked={selected}
                      onChange={() => setServiceLocationMode(mode)}
                      disabled={isSuspended}
                      className="sr-only"
                    />
                    <span
                      className={[
                        "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg border",
                        selected
                          ? "border-forest bg-forest text-white"
                          : "border-border bg-canvas text-forest",
                      ].join(" ")}
                    >
                      {mode === "home_visit" && (
                        <Home className="size-4" aria-hidden="true" />
                      )}
                      {mode === "in_shop" && (
                        <Store className="size-4" aria-hidden="true" />
                      )}
                      {mode === "both" && (
                        <MapPin className="size-4" aria-hidden="true" />
                      )}
                      {mode === "remote" && (
                        <Globe className="size-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                        <span>{meta.label}</span>
                        {selected && (
                          <Check
                            className="size-4 shrink-0 text-forest"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="block text-xs text-muted">
                        {meta.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {state.fieldErrors?.service_location_mode?.[0] && (
              <p role="alert" className="text-sm font-medium text-[#b42318]">
                {state.fieldErrors.service_location_mode[0]}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
            <FormField
              id={`listing_schedule_${idSuffix}`}
              label="Available Days / Hours (Optional)"
              error={state.fieldErrors?.service_schedule?.[0]}
            >
              <Input
                name="service_schedule"
                defaultValue={listing?.service_schedule ?? ""}
                disabled={isSuspended}
                placeholder="e.g., Mon–Sat, 9:00 AM – 5:00 PM"
              />
            </FormField>

            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink">
              <input
                type="checkbox"
                name="booking_required"
                defaultChecked={listing?.booking_required ?? false}
                disabled={isSuspended}
                className="size-4 shrink-0 accent-forest"
              />
              <span>Advance booking required</span>
            </label>
          </div>

          <FormField
            id={`listing_notes_${idSuffix}`}
            label="What's Included / Customer Requirements (Optional)"
            error={state.fieldErrors?.additional_notes?.[0]}
          >
            <Textarea
              name="additional_notes"
              defaultValue={listing?.additional_notes ?? ""}
              disabled={isSuspended}
              rows={2}
              placeholder="e.g., Includes basic inspection; customer provides power access or spare parts..."
            />
          </FormField>
        </div>
      )}

      {/* Payment Methods (Both Product & Service) */}
      <div className="space-y-3 rounded-2xl border border-border bg-canvas/70 p-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink">
            Accepted Payment Methods <span className="text-[#b42318]">*</span>
          </p>
          <p className="text-xs text-muted">
            Select one or multiple options. Selecting only Cash displays as{" "}
            <strong className="text-ink">Cash Only</strong> to buyers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PAYMENT_METHOD_VALUES.map((method) => {
            const selected = paymentMethods.includes(method);
            const meta = PAYMENT_METHOD_META[method];
            return (
              <label
                key={method}
                className={[
                  "flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                  selected
                    ? "border-forest bg-soft text-ink ring-1 ring-forest/25"
                    : "border-border bg-surface text-ink hover:bg-canvas",
                  isSuspended ? "pointer-events-none opacity-60" : "",
                ].join(" ")}
              >
                <input
                  type="checkbox"
                  name="payment_methods"
                  value={method}
                  checked={selected}
                  onChange={() => togglePaymentMethod(method)}
                  disabled={isSuspended}
                  className="sr-only"
                />
                <span
                  className={[
                    "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg border",
                    selected
                      ? "border-forest bg-forest text-white"
                      : "border-border bg-canvas text-forest",
                  ].join(" ")}
                >
                  {method === "cash" && (
                    <Banknote className="size-4" aria-hidden="true" />
                  )}
                  {method === "transfer" && (
                    <Landmark className="size-4" aria-hidden="true" />
                  )}
                  {method === "pos" && (
                    <CreditCard className="size-4" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                    <span>{meta.label}</span>
                    {selected && (
                      <Check
                        className="size-4 shrink-0 text-forest"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span className="block text-xs text-muted">
                    {meta.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {paymentMethods.length > 0 && (
          <p className="text-xs font-medium text-forest">
            Displays to buyers as:{" "}
            {isCashOnly
              ? "Cash Only"
              : paymentMethods
                  .map((m) => PAYMENT_METHOD_META[m].label)
                  .join(" · ")}
          </p>
        )}

        {state.fieldErrors?.payment_methods?.[0] && (
          <p role="alert" className="text-sm font-medium text-[#b42318]">
            {state.fieldErrors.payment_methods[0]}
          </p>
        )}
      </div>

      {!isSuspended && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Button
            type="submit"
            name="intent"
            value="pending_review"
            loading={isPending}
            disabled={isUploadingImages}
            className="w-full sm:w-auto"
          >
            <Send className="size-4 shrink-0" aria-hidden="true" />
            <span>Submit for Review</span>
          </Button>
          <Button
            type="submit"
            name="intent"
            value="draft"
            variant="secondary"
            loading={isPending}
            disabled={isUploadingImages}
            className="w-full sm:w-auto"
          >
            <Save className="size-4 shrink-0" aria-hidden="true" />
            <span>Save Draft</span>
          </Button>
          {listing && listing.status !== "archived" && (
            <Button
              type="submit"
              name="intent"
              value="archived"
              variant="outline"
              loading={isPending}
              disabled={isUploadingImages}
              className="w-full sm:w-auto"
            >
              Archive
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
