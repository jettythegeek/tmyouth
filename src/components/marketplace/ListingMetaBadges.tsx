import {
  Banknote,
  CalendarCheck,
  Clock,
  CreditCard,
  Globe,
  Home,
  Info,
  Landmark,
  Store,
  Tag,
  Truck,
} from "@/components/icons";
import {
  FULFILLMENT_OPTION_VALUES,
  ITEM_CONDITION_LABELS,
  SERVICE_LOCATION_META,
  getPaymentMethodDisplayItems,
  type FulfillmentOption,
  type ItemCondition,
  type PaymentMethod,
  type ServiceLocationMode,
} from "@/lib/listing-options";

export interface ListingMetaSource {
  listing_type?: string | null;
  fulfillment_options?: string[] | null;
  payment_methods?: string[] | null;
  delivery_note?: string | null;
  item_condition?: string | null;
  duration_estimate?: string | null;
  service_location_mode?: string | null;
  booking_required?: boolean | null;
  service_schedule?: string | null;
  additional_notes?: string | null;
}

export interface ListingMetaBadgesProps {
  item: ListingMetaSource;
  variant?: "compact" | "detailed";
}

function renderPaymentIcon(method: PaymentMethod) {
  switch (method) {
    case "cash":
      return <Banknote className="size-3.5 shrink-0" aria-hidden="true" />;
    case "transfer":
      return <Landmark className="size-3.5 shrink-0" aria-hidden="true" />;
    case "pos":
      return <CreditCard className="size-3.5 shrink-0" aria-hidden="true" />;
  }
}

function renderFulfillmentIcon(option: FulfillmentOption) {
  switch (option) {
    case "delivery":
      return <Truck className="size-3.5 shrink-0" aria-hidden="true" />;
    case "pickup":
      return <Store className="size-3.5 shrink-0" aria-hidden="true" />;
  }
}

function ServiceLocationChip({
  mode,
}: {
  mode: ServiceLocationMode;
}) {
  const meta = SERVICE_LOCATION_META[mode];
  return (
    <span
      title={meta.description}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#bfe0c8] bg-[#ecf7ef] px-2.5 py-1 text-xs font-semibold text-[#184f29]"
    >
      {mode === "home_visit" && (
        <Home className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      {mode === "in_shop" && (
        <Store className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      {mode === "both" && (
        <span className="inline-flex items-center gap-1" aria-hidden="true">
          <Home className="size-3.5 shrink-0" />
          <Store className="size-3.5 shrink-0" />
        </span>
      )}
      {mode === "remote" && (
        <Globe className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{meta.shortLabel}</span>
    </span>
  );
}

export function ListingMetaBadges({
  item,
  variant = "compact",
}: ListingMetaBadgesProps) {
  const isService = item.listing_type === "service";

  const fulfillmentOptions = (item.fulfillment_options ?? []).filter(
    (opt): opt is FulfillmentOption =>
      (FULFILLMENT_OPTION_VALUES as readonly string[]).includes(opt),
  );
  const paymentItems = getPaymentMethodDisplayItems(item.payment_methods);

  const conditionLabel =
    !isService &&
    item.item_condition &&
    item.item_condition in ITEM_CONDITION_LABELS
      ? ITEM_CONDITION_LABELS[item.item_condition as ItemCondition]
      : null;

  const serviceLocationMode =
    isService &&
    item.service_location_mode &&
    item.service_location_mode in SERVICE_LOCATION_META
      ? (item.service_location_mode as ServiceLocationMode)
      : null;

  const hasProductDetails =
    !isService &&
    (fulfillmentOptions.length > 0 ||
      Boolean(conditionLabel) ||
      Boolean(item.delivery_note));

  const hasServiceDetails =
    isService &&
    (Boolean(item.duration_estimate) ||
      Boolean(serviceLocationMode) ||
      Boolean(item.booking_required) ||
      Boolean(item.service_schedule) ||
      Boolean(item.additional_notes));

  const hasPaymentDetails = paymentItems.length > 0;

  if (!hasProductDetails && !hasServiceDetails && !hasPaymentDetails) {
    return null;
  }

  if (variant === "compact") {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {!isService &&
          fulfillmentOptions.map((opt) => (
            <span
              key={opt}
              className="inline-flex items-center gap-1 rounded-full border border-[#c7dcc3] bg-[#f1f8e7] px-2 py-0.5 text-[11px] font-semibold text-[#1c4425]"
            >
              {renderFulfillmentIcon(opt)}
              <span>{opt === "delivery" ? "Delivery" : "Pickup"}</span>
            </span>
          ))}

        {isService && item.duration_estimate && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#d6e0f0] bg-[#eef4fc] px-2 py-0.5 text-[11px] font-semibold text-[#1e4273]">
            <Clock className="size-3 shrink-0" aria-hidden="true" />
            <span>{item.duration_estimate}</span>
          </span>
        )}

        {isService && serviceLocationMode && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#bfe0c8] bg-[#ecf7ef] px-2 py-0.5 text-[11px] font-semibold text-[#184f29]">
            {serviceLocationMode === "home_visit" && (
              <Home className="size-3 shrink-0" aria-hidden="true" />
            )}
            {serviceLocationMode === "in_shop" && (
              <Store className="size-3 shrink-0" aria-hidden="true" />
            )}
            {serviceLocationMode === "both" && (
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                <Home className="size-3 shrink-0" />
                <Store className="size-3 shrink-0" />
              </span>
            )}
            {serviceLocationMode === "remote" && (
              <Globe className="size-3 shrink-0" aria-hidden="true" />
            )}
            <span>{SERVICE_LOCATION_META[serviceLocationMode].shortLabel}</span>
          </span>
        )}

        {paymentItems.map((pm) => (
          <span
            key={pm.key}
            className="inline-flex items-center gap-1 rounded-full border border-[#e6d5b8] bg-[#fcf6ea] px-2 py-0.5 text-[11px] font-semibold text-[#6d4e0e]"
          >
            {renderPaymentIcon(pm.key)}
            <span>{pm.label}</span>
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-border/80 bg-canvas/75 p-3 text-xs">
      {!isService && (fulfillmentOptions.length > 0 || conditionLabel) && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Fulfillment &amp; Details
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {fulfillmentOptions.map((opt) => (
              <span
                key={opt}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#c7dcc3] bg-[#f1f8e7] px-2.5 py-1 text-xs font-semibold text-[#1c4425]"
              >
                {renderFulfillmentIcon(opt)}
                <span>{opt === "delivery" ? "Delivery Available" : "Pickup Available"}</span>
              </span>
            ))}
            {conditionLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-ink">
                <Tag className="size-3.5 shrink-0 text-forest" aria-hidden="true" />
                <span>{conditionLabel}</span>
              </span>
            )}
          </div>
          {item.delivery_note && (
            <p className="text-xs leading-relaxed text-muted">
              {item.delivery_note}
            </p>
          )}
        </div>
      )}

      {!isService && fulfillmentOptions.length === 0 && !conditionLabel && item.delivery_note && (
        <p className="text-xs leading-relaxed text-muted">{item.delivery_note}</p>
      )}

      {isService &&
        (item.duration_estimate ||
          serviceLocationMode ||
          item.booking_required ||
          item.service_schedule) && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Service Delivery &amp; Timing
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {item.duration_estimate && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e0f0] bg-[#eef4fc] px-2.5 py-1 text-xs font-semibold text-[#1e4273]">
                  <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.duration_estimate}</span>
                </span>
              )}
              {serviceLocationMode && (
                <ServiceLocationChip mode={serviceLocationMode} />
              )}
              {item.booking_required && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f2d08a] bg-[#fef6e7] px-2.5 py-1 text-xs font-semibold text-[#7c4a03]">
                  <CalendarCheck className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Advance Booking</span>
                </span>
              )}
            </div>
            {item.service_schedule && (
              <p className="text-xs text-muted">
                <strong className="font-semibold text-ink">Schedule:</strong>{" "}
                {item.service_schedule}
              </p>
            )}
          </div>
        )}

      {isService && item.additional_notes && (
        <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-surface px-2.5 py-2 text-xs text-ink/90">
          <Info className="mt-0.5 size-3.5 shrink-0 text-forest" aria-hidden="true" />
          <p className="min-w-0 whitespace-pre-line leading-relaxed">
            {item.additional_notes}
          </p>
        </div>
      )}

      {hasPaymentDetails && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Accepted Payment
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {paymentItems.map((pm) => (
              <span
                key={pm.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e6d5b8] bg-[#fcf6ea] px-2.5 py-1 text-xs font-semibold text-[#6d4e0e]"
              >
                {renderPaymentIcon(pm.key)}
                <span>{pm.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
