export default function AdminLoading() {
  return (
    <div className="space-y-6 tpya-skeleton" aria-busy="true" aria-label="Loading admin workspace">
      <div className="space-y-2">
        <div className="h-4 w-36 max-w-full rounded-lg bg-soft" />
        <div className="h-8 w-64 max-w-full rounded-xl bg-soft" />
        <div className="h-4 w-full max-w-xl rounded-lg bg-soft" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 rounded-2xl border border-border bg-surface p-5"
          />
        ))}
      </div>

      <div className="h-64 rounded-2xl border border-border bg-surface" />
    </div>
  );
}
