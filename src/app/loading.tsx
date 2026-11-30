export default function RootLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page content"
      className="mx-auto w-full max-w-7xl space-y-6 px-4 py-10 sm:px-6 tpya-skeleton"
    >
      <div className="space-y-3">
        <div className="h-4 w-32 rounded-lg bg-border/70" />
        <div className="h-9 w-72 max-w-full rounded-xl bg-border/80" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-border/60" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-44 rounded-2xl border border-border bg-surface p-5" />
        <div className="h-44 rounded-2xl border border-border bg-surface p-5" />
        <div className="h-44 rounded-2xl border border-border bg-surface p-5 sm:col-span-2 lg:col-span-1" />
      </div>
    </div>
  );
}
