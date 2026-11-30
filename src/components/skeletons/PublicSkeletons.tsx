import * as React from "react";
import {
  Skeleton,
  SkeletonBreadcrumbs,
  SkeletonCard,
  SkeletonDarkBanner,
  SkeletonPillStrip,
  SkeletonScreen,
  SkeletonText,
} from "@/components/ui/Skeleton";

/**
 * Zero-JS Server Component replica of PublicShell chrome (sticky forest navbar +
 * mobile bottom tab bar) so navigating between public routes never flashes away
 * the navigation chrome.
 */
export function PublicShellSkeleton({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <SkeletonScreen
      label={label}
      className="flex min-h-dvh flex-col bg-canvas text-ink"
    >
      <header className="sticky top-0 z-30 border-b border-white/12 bg-[#1C4425]/96 text-white shadow-[0_6px_24px_-12px_rgba(19,49,26,0.55)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-h-11 items-center gap-2.5">
            <Skeleton tone="dark" className="size-9 rounded-xl" />
            <div className="space-y-1">
              <Skeleton tone="dark" className="h-4 w-20 rounded-md" />
              <Skeleton tone="dark" className="h-2.5 w-28 rounded-md" />
            </div>
          </div>

          <div className="hidden lg:flex lg:items-center lg:gap-2">
            <Skeleton tone="dark" className="h-8 w-16 rounded-full" />
            <Skeleton tone="dark" className="h-8 w-28 rounded-full" />
            <Skeleton tone="dark" className="h-8 w-24 rounded-full" />
            <Skeleton tone="dark" className="h-8 w-16 rounded-full" />
            <Skeleton tone="dark" className="h-8 w-28 rounded-full" />
          </div>

          <div className="hidden lg:flex lg:items-center lg:gap-2.5">
            <Skeleton tone="dark" className="h-9 w-20 rounded-full" />
            <Skeleton tone="dark" className="h-9 w-24 rounded-full" />
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <Skeleton tone="dark" className="h-9 w-20 rounded-full" />
            <Skeleton tone="dark" className="size-11 rounded-xl" />
          </div>
        </div>
      </header>

      <main className="min-w-0 flex-1 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-0">
        {children}
      </main>

      <div className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom,0px))]">
        <div className="grid w-full grid-cols-5 gap-1">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5"
            >
              <Skeleton tone="soft" className="size-4.5 rounded-md" />
              <Skeleton tone="soft" className="h-2.5 w-10 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonScreen>
  );
}

function FullBleedDarkHeroSkeleton({
  showRightIllustration = true,
}: {
  showRightIllustration?: boolean;
}) {
  return (
    <section className="bg-[#1C4425] py-10 text-white sm:py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="max-w-2xl flex-1 space-y-3">
          <Skeleton tone="dark" className="h-7 w-32 rounded-full" />
          <Skeleton
            tone="dark"
            className="h-9 w-72 max-w-full rounded-xl sm:h-11 sm:w-96"
          />
          <div className="space-y-2 pt-1">
            <Skeleton tone="dark" className="h-4 w-full max-w-xl" />
            <Skeleton tone="dark" className="h-4 w-4/5 max-w-lg" />
          </div>
        </div>
        {showRightIllustration && (
          <Skeleton
            tone="dark"
            className="hidden sm:block size-28 shrink-0 rounded-3xl"
          />
        )}
      </div>
    </section>
  );
}

export function HomeSkeleton() {
  return (
    <PublicShellSkeleton label="Loading TPYA home page">
      {/* Band 1 — Full-Bleed Dark Hero */}
      <section className="flex min-h-[420px] items-center bg-[#1C4425] py-16 sm:min-h-[480px] sm:py-24 lg:min-h-[540px] lg:py-28">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center space-y-6 px-4 text-center sm:px-6">
          <Skeleton tone="dark" className="h-7 w-56 rounded-full" />
          <div className="w-full max-w-3xl space-y-3">
            <Skeleton tone="dark" className="mx-auto h-10 w-full rounded-xl sm:h-12" />
            <Skeleton tone="dark" className="mx-auto h-10 w-4/5 rounded-xl sm:h-12" />
          </div>
          <div className="w-full max-w-2xl space-y-2">
            <Skeleton tone="dark" className="mx-auto h-4 w-full" />
            <Skeleton tone="dark" className="mx-auto h-4 w-3/4" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Skeleton tone="dark" className="h-8 w-28 rounded-full" />
            <Skeleton tone="dark" className="h-8 w-40 rounded-full" />
          </div>
        </div>
      </section>

      {/* Band 2 — App Hub 3-Col Photo Cards */}
      <section className="bg-[#F1F8E7] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2.5">
              <Skeleton className="h-7 w-32 rounded-full" />
              <Skeleton className="h-9 w-64 max-w-full rounded-xl" />
            </div>
            <Skeleton tone="soft" className="h-10 w-full max-w-md rounded-xl" />
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <SkeletonCard key={idx} className="p-4 space-y-4">
                <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
                <div className="space-y-3 px-1 pb-1">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="size-9 rounded-xl" />
                    <Skeleton className="h-6 w-36 rounded-lg" />
                  </div>
                  <SkeletonText lines={2} />
                  <Skeleton className="h-4 w-28" />
                </div>
              </SkeletonCard>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3 — What TPYA Does 2-Col Split */}
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          <Skeleton className="aspect-[4/3] w-full rounded-3xl" />
          <div className="space-y-5">
            <Skeleton className="h-7 w-32 rounded-full" />
            <Skeleton className="h-9 w-72 max-w-full rounded-xl" />
            <SkeletonText lines={2} />
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl bg-[#F1F8E7]/70 p-4"
                >
                  <Skeleton className="size-10 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton tone="soft" className="h-3.5 w-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Band 4 — What's Happening Now 2-Col Feed */}
      <section className="bg-[#FFF7F2] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="space-y-2.5">
            <Skeleton className="h-7 w-36 rounded-full" />
            <Skeleton className="h-9 w-72 max-w-full rounded-xl" />
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            {Array.from({ length: 2 }).map((_, col) => (
              <SkeletonCard key={col} className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-6 w-44 rounded-lg" />
                  <Skeleton tone="soft" className="h-4 w-16" />
                </div>
                <div className="divide-y divide-border">
                  {Array.from({ length: 3 }).map((_, row) => (
                    <div key={row} className="space-y-2 py-3.5 first:pt-1 last:pb-1">
                      <div className="flex gap-2">
                        <Skeleton className="h-5 w-20 rounded-full" />
                        <Skeleton tone="soft" className="h-5 w-24 rounded-full" />
                      </div>
                      <Skeleton className="h-5 w-3/4 rounded-lg" />
                      <Skeleton tone="soft" className="h-3.5 w-1/2" />
                    </div>
                  ))}
                </div>
              </SkeletonCard>
            ))}
          </div>
        </div>
      </section>
    </PublicShellSkeleton>
  );
}

export function AboutSkeleton() {
  return (
    <PublicShellSkeleton label="Loading About TPYA page">
      <section className="bg-[#1C4425] py-12 text-white sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14">
          <div className="space-y-4">
            <Skeleton tone="dark" className="h-7 w-36 rounded-full" />
            <Skeleton tone="dark" className="h-10 w-full max-w-lg rounded-xl sm:h-12" />
            <Skeleton tone="dark" className="h-10 w-4/5 max-w-md rounded-xl sm:h-12" />
            <div className="space-y-2 pt-1">
              <Skeleton tone="dark" className="h-4 w-full" />
              <Skeleton tone="dark" className="h-4 w-5/6" />
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Skeleton tone="dark" className="h-11 w-40 rounded-full" />
              <Skeleton tone="dark" className="h-11 w-44 rounded-full" />
            </div>
          </div>
          <Skeleton tone="dark" className="aspect-[4/3] w-full rounded-3xl" />
        </div>
      </section>

      <div className="bg-[#F1F8E7] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-16 px-4 sm:px-6">
          {/* Mission & Vision */}
          <div className="space-y-6">
            <Skeleton className="h-8 w-56 rounded-xl" />
            <div className="grid gap-6 md:grid-cols-2">
              <SkeletonCard className="p-6 space-y-3">
                <Skeleton className="h-6 w-28 rounded-full" />
                <Skeleton className="h-7 w-44 rounded-lg" />
                <SkeletonText lines={4} />
              </SkeletonCard>
              <SkeletonCard className="bg-[#E5F0D5] p-6 space-y-3">
                <Skeleton className="h-6 w-28 rounded-full" />
                <Skeleton className="h-7 w-44 rounded-lg" />
                <SkeletonText lines={4} />
              </SkeletonCard>
            </div>
          </div>

          {/* Objectives & Core Values */}
          <div className="grid gap-8 lg:grid-cols-2">
            <SkeletonCard className="p-6 space-y-4">
              <Skeleton className="h-7 w-48 rounded-lg" />
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <Skeleton className="size-6 shrink-0 rounded-full" />
                  <Skeleton tone="soft" className="h-4 flex-1" />
                </div>
              ))}
            </SkeletonCard>
            <SkeletonCard className="p-6 space-y-4">
              <Skeleton className="h-7 w-48 rounded-lg" />
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="rounded-2xl bg-[#F1F8E7] p-3.5 space-y-1.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton tone="soft" className="h-3 w-full" />
                  </div>
                ))}
              </div>
            </SkeletonCard>
          </div>

          {/* Executive Committee */}
          <div className="space-y-6">
            <Skeleton className="h-8 w-64 rounded-xl" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <SkeletonCard key={idx} className="p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-12 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-5 w-36" />
                      <Skeleton tone="soft" className="h-3.5 w-24" />
                    </div>
                  </div>
                  <SkeletonText lines={2} />
                </SkeletonCard>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function AnnouncementsSkeleton() {
  return (
    <PublicShellSkeleton label="Loading announcements">
      <FullBleedDarkHeroSkeleton />

      <div className="bg-[#F1F8E7] py-10 sm:py-14">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="rounded-3xl border border-[#1C4425]/12 bg-white p-4 shadow-xs sm:p-5">
            <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end">
              <div className="space-y-1.5">
                <Skeleton tone="soft" className="h-3.5 w-28" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Skeleton tone="soft" className="h-3.5 w-20" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <Skeleton className="h-11 w-full rounded-full sm:w-28" />
            </div>
          </div>

          <Skeleton tone="soft" className="h-4 w-44" />

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} className="flex flex-col justify-between p-5 sm:p-6 space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton tone="soft" className="h-5 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-6 w-11/12 rounded-lg" />
                  <SkeletonText lines={3} />
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <Skeleton tone="soft" className="h-3.5 w-24" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </SkeletonCard>
            ))}
          </div>
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function AnnouncementDetailSkeleton() {
  return (
    <PublicShellSkeleton label="Loading announcement details">
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <SkeletonBreadcrumbs items={3} />

        <SkeletonCard className="p-5 sm:p-8 space-y-6">
          <div className="space-y-4 border-b border-border pb-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton tone="soft" className="h-4 w-32" />
            </div>
            <Skeleton className="h-9 w-11/12 rounded-xl sm:h-10" />
            <Skeleton tone="soft" className="h-4 w-3/4" />
            <Skeleton className="h-10 w-32 rounded-full" />
          </div>

          <Skeleton className="h-56 w-full rounded-2xl sm:h-72" />
          <SkeletonText lines={5} />
          <SkeletonText lines={4} />
        </SkeletonCard>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-11 w-52 rounded-full" />
          <Skeleton tone="soft" className="h-11 w-48 rounded-full" />
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function ConstitutionSkeleton() {
  return (
    <PublicShellSkeleton label="Loading TPYA Constitution">
      <FullBleedDarkHeroSkeleton />

      <div className="bg-[#F1F8E7] py-10 sm:py-14">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          {/* Version summary card */}
          <SkeletonCard className="p-5 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton tone="soft" className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-7 w-80 max-w-full rounded-xl" />
            <div className="flex flex-wrap gap-3">
              <Skeleton tone="soft" className="h-4 w-36" />
              <Skeleton tone="soft" className="h-4 w-28" />
            </div>
          </SkeletonCard>

          {/* Search bar */}
          <div className="rounded-2xl border border-border bg-surface p-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Skeleton tone="soft" className="h-3.5 w-36" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <Skeleton tone="soft" className="h-4 w-32 sm:mb-3" />
          </div>

          {/* Sticky TOC + Article cards */}
          <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:items-start">
            <SkeletonCard rounded="2xl" className="hidden lg:block p-5 space-y-3">
              <Skeleton className="h-5 w-36 rounded-lg" />
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <Skeleton key={idx} tone="soft" className="h-9 w-full rounded-xl" />
                ))}
              </div>
            </SkeletonCard>

            <div className="min-w-0 space-y-6">
              {Array.from({ length: 4 }).map((_, idx) => (
                <SkeletonCard key={idx} rounded="2xl" className="p-5 sm:p-7 space-y-3">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-7 w-64 max-w-full rounded-lg" />
                  <SkeletonText lines={4} />
                </SkeletonCard>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function ContactSkeleton() {
  return (
    <PublicShellSkeleton label="Loading Contact TPYA page">
      <FullBleedDarkHeroSkeleton />

      <div className="bg-[#F1F8E7] py-10 sm:py-14">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          {/* Left: Official Channels + Notice */}
          <div className="space-y-5">
            <SkeletonCard className="p-6 space-y-5">
              <Skeleton className="h-6 w-32 rounded-full" />
              <Skeleton className="h-7 w-48 rounded-lg" />
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <Skeleton className="size-10 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton tone="soft" className="h-3.5 w-20" />
                      <Skeleton className="h-4 w-52 max-w-full" />
                    </div>
                  </div>
                ))}
              </div>
            </SkeletonCard>
            <SkeletonCard className="bg-[#E5F0D5] p-6 space-y-3">
              <Skeleton className="h-5 w-44 rounded-lg" />
              <SkeletonText lines={2} />
              <Skeleton className="h-10 w-40 rounded-full" />
            </SkeletonCard>
          </div>

          {/* Right: Contact Form */}
          <SkeletonCard className="p-6 space-y-5">
            <Skeleton className="h-7 w-48 rounded-lg" />
            <Skeleton tone="soft" className="h-4 w-72 max-w-full" />
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton tone="soft" className="h-3.5 w-28" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                </div>
              ))}
              <div className="space-y-1.5">
                <Skeleton tone="soft" className="h-3.5 w-24" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </div>
              <Skeleton className="h-12 w-full rounded-full" />
            </div>
          </SkeletonCard>
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function EventsSkeleton() {
  return (
    <PublicShellSkeleton label="Loading TPYA events">
      <div className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6 sm:py-8">
        <SkeletonDarkBanner badges={1} showAction showRightMedia />
        <SkeletonPillStrip count={8} scrollable />

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-7 w-48 rounded-lg" />
            <Skeleton tone="soft" className="h-6 w-20 rounded-full" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} rounded="2xl" className="overflow-hidden flex flex-col justify-between">
                <div>
                  <Skeleton className="h-44 w-full rounded-none" />
                  <div className="p-5 space-y-3">
                    <div className="flex gap-2">
                      <Skeleton className="h-5 w-20 rounded-full" />
                      <Skeleton tone="soft" className="h-5 w-24 rounded-full" />
                    </div>
                    <Skeleton className="h-6 w-11/12 rounded-lg" />
                    <SkeletonText lines={2} />
                    <div className="rounded-xl bg-[#F1F8E7]/70 p-3 space-y-2">
                      <Skeleton tone="soft" className="h-3.5 w-3/4" />
                      <Skeleton tone="soft" className="h-3.5 w-2/3" />
                    </div>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Skeleton className="h-11 w-full rounded-full" />
                </div>
              </SkeletonCard>
            ))}
          </div>
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function EventDetailSkeleton() {
  return (
    <PublicShellSkeleton label="Loading event details">
      <div className="mx-auto max-w-4xl space-y-6 px-3 py-6 sm:px-6 sm:py-8">
        <SkeletonBreadcrumbs items={3} />

        <SkeletonCard className="overflow-hidden">
          <Skeleton className="h-48 w-full rounded-none sm:h-64" />
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton tone="soft" className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="h-9 w-5/6 rounded-xl" />

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas/70 p-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton tone="soft" className="h-3 w-20" />
                  <Skeleton className="h-4 w-44 max-w-full" />
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <Skeleton className="h-6 w-40 rounded-lg" />
              <SkeletonText lines={4} />
            </div>
          </div>
        </SkeletonCard>

        <SkeletonCard className="p-5 sm:p-6 space-y-4">
          <Skeleton className="h-6 w-52 rounded-lg" />
          <Skeleton tone="soft" className="h-4 w-72 max-w-full" />
          <Skeleton className="h-11 w-44 rounded-full" />
        </SkeletonCard>

        <Skeleton className="h-10 w-52 rounded-full" />
      </div>
    </PublicShellSkeleton>
  );
}

export function JoinSkeleton() {
  return (
    <PublicShellSkeleton label="Loading TPYA membership registration">
      <section className="bg-[#F1F8E7] py-8 sm:py-14">
        <div className="mx-auto max-w-xl space-y-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-7 w-44 rounded-full" />
            <Skeleton tone="soft" className="size-6 rounded-full" />
          </div>

          <SkeletonCard className="p-5 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-8 w-44 rounded-xl" />
                <Skeleton tone="soft" className="h-4 w-64 max-w-full" />
              </div>
              <Skeleton className="size-14 shrink-0 rounded-2xl" />
            </div>

            <div className="space-y-2.5">
              <Skeleton tone="soft" className="h-2 w-full rounded-full" />
              <div className="grid grid-cols-3 gap-1.5">
                <Skeleton className="h-8 w-full rounded-xl" />
                <Skeleton tone="soft" className="h-8 w-full rounded-xl" />
                <Skeleton tone="soft" className="h-8 w-full rounded-xl" />
              </div>
            </div>

            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton tone="soft" className="h-3.5 w-28" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                </div>
              ))}
            </div>

            <Skeleton className="h-12 w-full rounded-full" />
          </SkeletonCard>
        </div>
      </section>
    </PublicShellSkeleton>
  );
}

export function LoginSkeleton() {
  return (
    <PublicShellSkeleton label="Loading TPYA sign in">
      <section className="bg-[#F1F8E7] py-10 sm:py-16">
        <div className="mx-auto max-w-md space-y-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-7 w-40 rounded-full" />
            <Skeleton tone="soft" className="size-6 rounded-full" />
          </div>

          <SkeletonCard className="p-5 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-8 w-44 rounded-xl" />
                <Skeleton tone="soft" className="h-4 w-56 max-w-full" />
              </div>
              <Skeleton className="size-14 shrink-0 rounded-2xl" />
            </div>

            {/* 2-tab Password / Magic Link switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F1F8E7] p-1">
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton tone="soft" className="h-11 w-full rounded-xl" />
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Skeleton tone="soft" className="h-3.5 w-32" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Skeleton tone="soft" className="h-3.5 w-24" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <div className="flex justify-end">
                <Skeleton tone="soft" className="h-4 w-28" />
              </div>
              <Skeleton tone="accent" className="h-12 w-full rounded-full" />
            </div>
          </SkeletonCard>
        </div>
      </section>
    </PublicShellSkeleton>
  );
}

export function MarketplaceSkeleton() {
  return (
    <PublicShellSkeleton label="Loading youth marketplace">
      <div className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6 sm:py-8">
        {/* Light gradient hero */}
        <div className="rounded-3xl border border-[#DCE7D8] bg-gradient-to-br from-[#F1F8E7] via-[#E5F0D5] to-[#FFF4EE] p-5 sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="space-y-4">
              <Skeleton className="h-7 w-32 rounded-full" />
              <Skeleton className="h-9 w-80 max-w-full rounded-xl sm:h-10" />
              <SkeletonText lines={2} className="max-w-2xl" />
              <Skeleton tone="accent" className="h-11 w-44 rounded-full" />
            </div>
            <div className="hidden lg:block">
              <Skeleton className="aspect-[4/3] w-52 rounded-2xl" />
            </div>
          </div>
        </div>

        {/* Search form */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#DCE7D8] bg-white p-4 sm:flex-row sm:items-end sm:p-5">
          <div className="flex-1 space-y-1.5">
            <Skeleton tone="soft" className="h-3.5 w-36" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <Skeleton className="h-11 w-full rounded-full sm:w-28" />
        </div>

        <SkeletonPillStrip count={9} scrollable />

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} rounded="2xl" className="overflow-hidden flex flex-col justify-between">
              <div>
                <Skeleton className="h-40 w-full rounded-none" />
                <div className="p-5 space-y-3">
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-24 rounded-full" />
                    <Skeleton tone="soft" className="h-5 w-20 rounded-full" />
                  </div>
                  <Skeleton className="h-6 w-4/5 rounded-lg" />
                  <SkeletonText lines={2} />
                  <div className="rounded-xl bg-[#F1F8E7]/70 p-3 space-y-2">
                    <Skeleton tone="soft" className="h-3.5 w-3/4" />
                    <Skeleton tone="soft" className="h-3.5 w-1/2" />
                  </div>
                </div>
              </div>
              <div className="px-5 pb-5">
                <Skeleton className="h-11 w-full rounded-full" />
              </div>
            </SkeletonCard>
          ))}
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function MarketplaceDetailSkeleton() {
  return (
    <PublicShellSkeleton label="Loading business storefront">
      <div className="mx-auto max-w-5xl space-y-6 px-3 py-6 sm:px-6 sm:py-8">
        <SkeletonBreadcrumbs items={3} />

        <SkeletonCard className="overflow-hidden">
          <div className="relative h-44 border-b border-border bg-soft sm:h-56">
            <Skeleton className="h-full w-full rounded-none" />
            <div className="absolute -bottom-6 left-4 rounded-2xl border-2 border-surface bg-surface p-1 sm:left-6">
              <Skeleton className="size-16 rounded-xl sm:size-20" />
            </div>
          </div>

          <div className="p-5 pt-10 sm:p-6 sm:pt-12 space-y-5">
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton tone="soft" className="h-6 w-28 rounded-full" />
            </div>
            <Skeleton className="h-9 w-72 max-w-full rounded-xl" />
            <SkeletonText lines={3} />

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas/70 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Skeleton tone="soft" className="h-3 w-24" />
                <Skeleton className="h-4 w-44" />
              </div>
              <div className="space-y-1.5">
                <Skeleton tone="soft" className="h-3 w-24" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Skeleton className="h-11 w-36 rounded-full" />
              <Skeleton tone="soft" className="h-11 w-36 rounded-full" />
            </div>
          </div>
        </SkeletonCard>

        {/* Catalogue 2-col grid */}
        <div className="space-y-4">
          <Skeleton className="h-7 w-56 rounded-lg" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <SkeletonCard key={idx} rounded="2xl" className="overflow-hidden p-5 space-y-3">
                <Skeleton className="h-40 w-full rounded-xl" />
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-lg" />
                </div>
                <Skeleton className="h-6 w-3/4 rounded-lg" />
                <SkeletonText lines={2} />
                <Skeleton className="h-10 w-36 rounded-full" />
              </SkeletonCard>
            ))}
          </div>
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function OpportunitiesSkeleton() {
  return (
    <PublicShellSkeleton label="Loading opportunities">
      <div className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6 sm:py-8">
        <SkeletonDarkBanner badges={1} showAction showRightMedia />
        <SkeletonPillStrip count={7} scrollable />

        {/* 4-col tinted filter drawer */}
        <div className="space-y-4 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/75 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-1.5">
                <Skeleton tone="soft" className="h-3.5 w-24" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton tone="soft" className="h-5 w-48" />
            <Skeleton className="h-10 w-32 rounded-full" />
          </div>
        </div>

        <Skeleton tone="soft" className="h-4 w-44" />

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} rounded="2xl" className="flex flex-col justify-between p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton tone="soft" className="h-5 w-24 rounded-full" />
                </div>
                <Skeleton className="h-6 w-11/12 rounded-lg" />
                <Skeleton tone="accent" className="h-4 w-40" />
                <SkeletonText lines={3} />
                <div className="rounded-xl bg-[#F1F8E7]/70 p-3 space-y-2">
                  <Skeleton tone="soft" className="h-3.5 w-2/3" />
                  <Skeleton tone="soft" className="h-3.5 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-11 w-full rounded-full" />
            </SkeletonCard>
          ))}
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function OpportunityDetailSkeleton() {
  return (
    <PublicShellSkeleton label="Loading opportunity details">
      <div className="mx-auto max-w-4xl space-y-6 px-3 py-6 sm:px-6 sm:py-8">
        <SkeletonBreadcrumbs items={3} />

        <SkeletonCard className="p-5 sm:p-6 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton tone="soft" className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-9 w-5/6 rounded-xl" />
            <Skeleton tone="accent" className="h-4 w-48" />
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Skeleton className="h-10 w-32 rounded-full" />
              <Skeleton tone="soft" className="h-10 w-28 rounded-full" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas/70 p-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-1.5">
                <Skeleton tone="soft" className="h-3 w-20" />
                <Skeleton className="h-4 w-40" />
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <Skeleton className="h-6 w-44 rounded-lg" />
            <SkeletonText lines={5} />
          </div>

          <div className="rounded-xl border border-border bg-soft/45 p-4 space-y-2">
            <Skeleton className="h-5 w-48 rounded-lg" />
            <SkeletonText lines={2} />
          </div>
        </SkeletonCard>

        <SkeletonCard className="bg-soft/40 p-5 sm:p-6 space-y-4">
          <Skeleton className="h-6 w-36 rounded-lg" />
          <SkeletonText lines={2} />
          <Skeleton className="h-11 w-48 rounded-full" />
        </SkeletonCard>
      </div>
    </PublicShellSkeleton>
  );
}

export function LegalPageSkeleton({ label }: { label: string }) {
  return (
    <PublicShellSkeleton label={label}>
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="space-y-4">
          <SkeletonBreadcrumbs items={2} />
          <Skeleton className="h-6 w-36 rounded-full" />
          <Skeleton className="h-10 w-80 max-w-full rounded-xl" />
          <Skeleton tone="soft" className="h-4 w-64 max-w-full" />
        </div>

        <SkeletonCard className="p-5 sm:p-8 space-y-6">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="space-y-2.5">
              <Skeleton className="h-6 w-56 max-w-full rounded-lg" />
              <SkeletonText lines={3} />
            </div>
          ))}
          <div className="rounded-2xl border border-border bg-soft/60 p-4 space-y-2.5">
            <Skeleton className="h-5 w-48 rounded-lg" />
            <SkeletonText lines={2} />
          </div>
        </SkeletonCard>

        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-11 w-44 rounded-full" />
          <Skeleton tone="soft" className="h-11 w-36 rounded-full" />
        </div>
      </div>
    </PublicShellSkeleton>
  );
}

export function VerifyCardSkeleton() {
  return (
    <PublicShellSkeleton label="Verifying membership credential">
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div className="space-y-3">
          <SkeletonBreadcrumbs items={2} />
          <Skeleton className="h-6 w-40 rounded-full" />
          <Skeleton className="h-9 w-72 max-w-full rounded-xl" />
          <Skeleton tone="soft" className="h-4 w-80 max-w-full" />
        </div>

        <SkeletonCard className="p-5 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-6 rounded-full" />
              <Skeleton className="h-5 w-44 rounded-lg" />
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>

          <div className="flex items-center gap-4">
            <Skeleton className="size-16 shrink-0 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-6 w-48 max-w-full rounded-lg" />
              <Skeleton tone="soft" className="h-4 w-32" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-canvas p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Skeleton tone="soft" className="h-3 w-28" />
              <Skeleton className="h-5 w-36" />
            </div>
            <div className="space-y-1.5">
              <Skeleton tone="soft" className="h-3 w-24" />
              <Skeleton className="h-5 w-32" />
            </div>
          </div>

          <Skeleton tone="soft" className="h-3.5 w-full" />
        </SkeletonCard>
      </div>
    </PublicShellSkeleton>
  );
}
