export default function MemberLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading member portal content"
      className="mx-auto max-w-5xl space-y-6 tpya-skeleton"
    >
      <div className="space-y-2">
        <div className="h-4 w-36 rounded-lg bg-border/70" />
        <div className="h-8 w-64 max-w-full rounded-xl bg-border/80" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-border/60" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-32 rounded-2xl border border-border bg-surface p-4" />
        <div className="h-32 rounded-2xl border border-border bg-surface p-4" />
        <div className="h-32 rounded-2xl border border-border bg-surface p-4 sm:col-span-2 lg:col-span-1" />
      </div>

      <div className="h-64 rounded-2xl border border-border bg-surface p-6" />
    </div>
  );
}
