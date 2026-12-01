import { PublicShellSkeleton } from "@/components/skeletons/PublicSkeletons";
import { Skeleton, SkeletonBreadcrumbs } from "@/components/ui/Skeleton";

export default function MemberProfileLoading() {
  return (
    <PublicShellSkeleton label="Loading member profile">
      <div className="bg-[#F1F8E7] py-6 sm:py-10">
        <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
          <SkeletonBreadcrumbs items={3} />

          {/* Profile Header Card Skeleton */}
          <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
            <Skeleton tone="dark" className="h-40 w-full rounded-none sm:h-52" />
            <div className="px-4 pb-5 sm:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                  <Skeleton className="-mt-14 size-28 rounded-full border-4 border-surface sm:-mt-16 sm:size-36" />
                  <div className="space-y-2 pb-1">
                    <Skeleton className="h-7 w-56 rounded-lg" />
                    <Skeleton className="h-4 w-44 rounded-md" />
                    <Skeleton className="h-3.5 w-64 rounded-md" />
                  </div>
                </div>
                <div className="flex gap-2 pb-1">
                  <Skeleton className="h-9 w-28 rounded-xl" />
                  <Skeleton className="h-9 w-24 rounded-xl" />
                </div>
              </div>
            </div>
            <div className="flex gap-4 border-t border-border px-6 py-3">
              <Skeleton className="h-5 w-20 rounded-md" />
              <Skeleton className="h-5 w-16 rounded-md" />
              <Skeleton className="h-5 w-24 rounded-md" />
              <Skeleton className="h-5 w-32 rounded-md" />
            </div>
          </div>

          {/* Two-Column Body Skeleton */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
                <Skeleton className="h-5 w-20 rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-5/6 rounded-md" />
                <Skeleton className="h-4 w-3/4 rounded-md" />
                <Skeleton className="h-4 w-2/3 rounded-md" />
              </div>
            </div>
            <div className="space-y-4 lg:col-span-7">
              <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
                <Skeleton className="h-36 w-full rounded-xl" />
                <Skeleton className="h-5 w-48 rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-4/5 rounded-md" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicShellSkeleton>
  );
}
