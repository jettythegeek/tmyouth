import * as React from "react";

export type SkeletonTone = "default" | "soft" | "dark" | "accent";

const TONE_CLASS: Record<SkeletonTone, string> = {
  default: "tpya-skel",
  soft: "tpya-skel tpya-skel-soft",
  dark: "tpya-skel tpya-skel-dark",
  accent: "tpya-skel tpya-skel-accent",
};

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: SkeletonTone;
}

/**
 * Single compositor-animated skeleton bone (pure Server Component, zero client JS).
 */
export function Skeleton({
  tone = "default",
  className = "",
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={[TONE_CLASS[tone], "rounded-lg", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export interface SkeletonScreenProps {
  label: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Accessible loading-page wrapper: exposes busy state via `aria-busy` and a
 * visually hidden indeterminate native `<progress>` (no `aria-label` on a plain
 * `<div>` and no live-region spam).
 */
export function SkeletonScreen({
  label,
  className = "",
  children,
}: SkeletonScreenProps) {
  return (
    <div
      aria-busy="true"
      className={["tpya-skeleton-root", className].filter(Boolean).join(" ")}
    >
      <progress className="visually-hidden" aria-label={label} />
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </div>
  );
}

export interface SkeletonCardProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: "2xl" | "3xl";
}

export function SkeletonCard({
  rounded = "3xl",
  className = "",
  ...props
}: SkeletonCardProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        rounded === "3xl"
          ? "min-w-0 rounded-3xl border border-border bg-surface shadow-[0_2px_14px_-4px_rgba(28,68,37,0.08)]"
          : "min-w-0 rounded-2xl border border-[#DCE7D8] bg-white",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function SkeletonText({
  lines = 3,
  tone = "soft",
  className = "",
}: {
  lines?: number;
  tone?: SkeletonTone;
  className?: string;
}) {
  const widths = ["w-full", "w-11/12", "w-4/5", "w-5/6", "w-2/3"];
  return (
    <div className={["space-y-2", className].filter(Boolean).join(" ")}>
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          tone={tone}
          className={`h-3.5 ${widths[idx % widths.length]}`}
        />
      ))}
    </div>
  );
}

export function SkeletonBreadcrumbs({ items = 2 }: { items?: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {Array.from({ length: items }).map((_, idx) => (
        <React.Fragment key={idx}>
          <Skeleton
            tone="soft"
            className={idx === items - 1 ? "h-3.5 w-28" : "h-3.5 w-16"}
          />
          {idx < items - 1 && (
            <span className="h-3 w-1.5 rounded-full bg-border" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export interface SkeletonPageHeaderProps {
  breadcrumbs?: number;
  badges?: number;
  actions?: number;
  borderBottom?: boolean;
  noticeBanner?: boolean;
}

/**
 * Mirrors both `MemberPageHeader` (with bottom border) and `AdminPageHeader`
 * (with optional badges row and right-aligned action buttons).
 */
export function SkeletonPageHeader({
  breadcrumbs = 2,
  badges = 0,
  actions = 0,
  borderBottom = false,
  noticeBanner = false,
}: SkeletonPageHeaderProps) {
  return (
    <div className="space-y-4">
      <div
        className={[
          "space-y-3",
          borderBottom ? "border-b border-border pb-4" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {breadcrumbs > 0 && <SkeletonBreadcrumbs items={breadcrumbs} />}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            {badges > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {Array.from({ length: badges }).map((_, idx) => (
                  <Skeleton
                    key={idx}
                    className="h-6 w-24 rounded-full"
                  />
                ))}
              </div>
            )}
            <Skeleton className="h-8 w-64 max-w-full rounded-xl sm:h-9 sm:w-80" />
            <Skeleton tone="soft" className="h-4 w-full max-w-xl" />
          </div>
          {actions > 0 && (
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:shrink-0 sm:flex-row sm:flex-wrap sm:items-center">
              {Array.from({ length: actions }).map((_, idx) => (
                <Skeleton
                  key={idx}
                  className="h-10 w-full rounded-full sm:w-36"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {noticeBanner && (
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-soft/60 p-4">
          <Skeleton className="size-5 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton tone="soft" className="h-3.5 w-full max-w-2xl" />
          </div>
        </div>
      )}
    </div>
  );
}

export function SkeletonDarkBanner({
  badges = 2,
  showAction = true,
  showRightMedia = false,
  showLocationLine = false,
}: {
  badges?: number;
  showAction?: boolean;
  showRightMedia?: boolean;
  showLocationLine?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#1C4425] p-5 text-white shadow-sm sm:p-7">
      <div
        className={
          showRightMedia
            ? "grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center"
            : "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
        }
      >
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {Array.from({ length: badges }).map((_, idx) => (
              <Skeleton
                key={idx}
                tone="dark"
                className={
                  idx === 0 ? "h-6 w-28 rounded-full" : "h-6 w-24 rounded-full"
                }
              />
            ))}
          </div>
          <Skeleton
            tone="dark"
            className="h-8 w-72 max-w-full rounded-xl sm:h-10 sm:w-96"
          />
          <div className="space-y-2 max-w-2xl">
            <Skeleton tone="dark" className="h-4 w-full" />
            <Skeleton tone="dark" className="h-4 w-4/5" />
          </div>
          {showLocationLine && (
            <Skeleton tone="dark" className="h-3.5 w-56 rounded-md" />
          )}
          {showRightMedia && showAction && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Skeleton tone="dark" className="h-11 w-44 rounded-full" />
            </div>
          )}
        </div>

        {showRightMedia ? (
          <div className="hidden lg:block">
            <Skeleton
              tone="dark"
              className="aspect-[4/3] w-52 rounded-2xl"
            />
          </div>
        ) : (
          showAction && (
            <Skeleton
              tone="dark"
              className="h-11 w-full shrink-0 rounded-full sm:w-44"
            />
          )
        )}
      </div>
    </div>
  );
}

export function SkeletonStatGrid({
  count = 4,
  columns = 4,
}: {
  count?: number;
  columns?: 3 | 4;
}) {
  const gridClass =
    columns === 4
      ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className={gridClass}>
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} rounded="2xl" className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2.5">
              <Skeleton tone="soft" className="h-3.5 w-24" />
              <Skeleton className="h-8 w-16 rounded-xl" />
              <Skeleton tone="soft" className="h-3.5 w-32" />
            </div>
            <Skeleton tone="soft" className="size-11 shrink-0 rounded-xl" />
          </div>
        </SkeletonCard>
      ))}
    </div>
  );
}

export function SkeletonPillStrip({
  count = 6,
  scrollable = false,
}: {
  count?: number;
  scrollable?: boolean;
}) {
  const widths = ["w-24", "w-28", "w-24", "w-20", "w-28", "w-20", "w-24", "w-28", "w-24"];
  return (
    <div
      className={
        scrollable
          ? "flex flex-nowrap gap-2 overflow-hidden pb-1"
          : "flex flex-wrap items-center gap-2"
      }
    >
      {Array.from({ length: count }).map((_, idx) => (
        <Skeleton
          key={idx}
          tone={idx === 0 ? "default" : "soft"}
          className={`h-10 shrink-0 rounded-full ${widths[idx % widths.length]}`}
        />
      ))}
    </div>
  );
}

export function SkeletonFilterBar({
  fields = 3,
  columns = 4,
  showBottomRow = true,
}: {
  fields?: number;
  columns?: 3 | 4;
  showBottomRow?: boolean;
}) {
  const gridClass =
    columns === 4
      ? "grid grid-cols-1 gap-3 sm:grid-cols-4"
      : "grid grid-cols-1 gap-3 sm:grid-cols-3";

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
      <div className={gridClass}>
        {Array.from({ length: fields }).map((_, idx) => (
          <div
            key={idx}
            className={
              idx === 0 && fields < columns ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"
            }
          >
            <Skeleton tone="soft" className="h-3.5 w-20" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ))}
      </div>
      {showBottomRow && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Skeleton className="h-10 w-28 rounded-full" />
          <Skeleton tone="soft" className="h-10 w-20 rounded-full" />
        </div>
      )}
    </div>
  );
}

export function SkeletonTable({
  columns = 4,
  rows = 5,
  withCardWrapper = false,
  titleWidth = "w-48",
}: {
  columns?: number;
  rows?: number;
  withCardWrapper?: boolean;
  titleWidth?: string;
}) {
  const tableInner = (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      {/* Desktop header strip */}
      <div
        className="hidden sm:grid gap-4 border-b border-border bg-soft px-4 py-3.5"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns }).map((_, idx) => (
          <Skeleton key={idx} className="h-3.5 w-24 max-w-full" />
        ))}
      </div>

      {/* Rows */}
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="grid grid-cols-1 gap-2.5 px-4 py-3.5 sm:grid-cols-[var(--skel-cols)] sm:items-center sm:gap-4"
            style={
              {
                "--skel-cols": `repeat(${columns}, minmax(0, 1fr))`,
              } as React.CSSProperties
            }
          >
            {Array.from({ length: columns }).map((_, cIdx) => (
              <div key={cIdx} className="space-y-1.5">
                <Skeleton
                  tone={cIdx === 0 ? "default" : "soft"}
                  className={
                    cIdx === 0
                      ? "h-4 w-36 max-w-full"
                      : cIdx === columns - 1
                        ? "h-8 w-24 rounded-full"
                        : "h-4 w-28 max-w-full"
                  }
                />
                {cIdx === 0 && (
                  <Skeleton tone="soft" className="h-3 w-24 max-w-full" />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );

  if (!withCardWrapper) return tableInner;

  return (
    <SkeletonCard rounded="2xl" className="p-4 sm:p-6 space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <Skeleton className={`h-6 ${titleWidth} max-w-full rounded-lg`} />
          <Skeleton tone="soft" className="h-3.5 w-72 max-w-full" />
        </div>
      </div>
      {tableInner}
    </SkeletonCard>
  );
}

export function SkeletonFormCard({
  fields = 4,
  columns = 2,
  withTextarea = true,
  titleWidth = "w-52",
}: {
  fields?: number;
  columns?: 1 | 2 | 3 | 4;
  withTextarea?: boolean;
  titleWidth?: string;
}) {
  const gridMap = {
    1: "grid grid-cols-1 gap-4",
    2: "grid grid-cols-1 gap-4 sm:grid-cols-2",
    3: "grid grid-cols-1 gap-4 sm:grid-cols-3",
    4: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
  } as const;

  return (
    <SkeletonCard className="p-4 sm:p-6 space-y-5">
      <div className="space-y-1.5">
        <Skeleton className={`h-6 ${titleWidth} max-w-full rounded-lg`} />
        <Skeleton tone="soft" className="h-3.5 w-80 max-w-full" />
      </div>

      <div className={gridMap[columns]}>
        {Array.from({ length: fields }).map((_, idx) => (
          <div key={idx} className="space-y-1.5">
            <Skeleton tone="soft" className="h-3.5 w-24" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ))}
      </div>

      {withTextarea && (
        <div className="space-y-1.5">
          <Skeleton tone="soft" className="h-3.5 w-28" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>
    </SkeletonCard>
  );
}

export function SkeletonDigitalCard() {
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-3xl bg-[#13311A] shadow-sm">
        <div className="h-2 w-full bg-[#FEB835]/70" />
        <div className="p-5 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <Skeleton tone="dark" className="h-6 w-40 rounded-lg" />
            <Skeleton tone="dark" className="h-6 w-20 rounded-full" />
          </div>
          <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <Skeleton
                  tone="dark"
                  className="size-14 shrink-0 rounded-2xl sm:size-16"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton tone="dark" className="h-6 w-44 max-w-full rounded-lg" />
                  <Skeleton tone="dark" className="h-3.5 w-32 max-w-full" />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-white/15 bg-white/5 p-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Skeleton tone="dark" className="h-3 w-20" />
                  <Skeleton tone="dark" className="h-4 w-28" />
                </div>
                <div className="space-y-1.5">
                  <Skeleton tone="dark" className="h-3 w-20" />
                  <Skeleton tone="dark" className="h-4 w-24" />
                </div>
              </div>
            </div>
            <div className="flex justify-center">
              <Skeleton
                tone="dark"
                className="size-36 rounded-2xl sm:size-40"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Skeleton className="h-10 w-36 rounded-full" />
        <Skeleton tone="soft" className="h-10 w-40 rounded-full" />
      </div>
    </div>
  );
}

export function SkeletonPagination() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
      <Skeleton tone="soft" className="h-4 w-36" />
      <div className="flex items-center gap-2">
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
    </div>
  );
}
