const block = "animate-pulse rounded-2xl bg-ink/10";

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl bg-white">
          <div className="h-44 animate-pulse bg-ink/10" />
          <div className="space-y-3 p-4">
            <div className={`${block} h-3 w-1/4`} />
            <div className={`${block} h-5 w-3/4`} />
            <div className={`${block} h-4 w-1/2`} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <main role="status" aria-label="Loading" className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div className={`${block} h-9 w-60`} />
      {children}
    </main>
  );
}

export function RowSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }, (_, i) => <div key={i} className={`${block} h-28`} />)}
    </div>
  );
}