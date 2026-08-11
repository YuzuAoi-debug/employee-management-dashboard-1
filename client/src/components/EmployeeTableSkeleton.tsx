/**
 * Civic Ledger visual reminder: loading uses restrained ledger-like shimmer,
 * not a spinning loader or noisy placeholder dashboard.
 */

function SkeletonBar({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton-shimmer block rounded-md ${className}`} />;
}

export function EmployeeTableSkeleton() {
  return (
    <div className="overflow-x-auto" role="status" aria-label="Loading employee directory">
      <table className="w-full min-w-[720px] border-collapse text-left">
        <thead>
          <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-ink/35">
            <th className="px-5 py-3 font-mono font-medium">Employee</th>
            <th className="px-4 py-3 font-mono font-medium">Department</th>
            <th className="px-4 py-3 font-mono font-medium">Location</th>
            <th className="px-4 py-3 font-mono font-medium">Status</th>
            <th className="px-4 py-3 font-mono font-medium">Joined</th>
            <th className="px-5 py-3 text-right font-mono font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, index) => (
            <tr key={`employee-skeleton-${index}`} className="border-b border-line/70 last:border-0">
              <td className="px-5 py-3.5"><div className="flex items-center gap-3"><SkeletonBar className="h-9 w-9 rounded-xl" /><span className="space-y-1.5"><SkeletonBar className="h-2.5 w-28" /><SkeletonBar className="h-2 w-16" /></span></div></td>
              <td className="px-4 py-3.5"><span className="space-y-1.5"><SkeletonBar className="h-2.5 w-20" /><SkeletonBar className="h-2 w-28" /></span></td>
              <td className="px-4 py-3.5"><SkeletonBar className="h-2.5 w-14" /></td>
              <td className="px-4 py-3.5"><SkeletonBar className="h-5 w-16 rounded-full" /></td>
              <td className="px-4 py-3.5"><SkeletonBar className="h-2.5 w-20" /></td>
              <td className="px-5 py-3.5"><div className="flex justify-end"><SkeletonBar className="h-8 w-16 rounded-lg" /></div></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sr-only">Loading employee records…</p>
    </div>
  );
}
