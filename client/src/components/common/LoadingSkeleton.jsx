export const LoadingSkeleton = ({ rows = 4, className = '' }) => (
  <div className={`space-y-3 ${className}`}>
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="h-12 w-full animate-pulse rounded-lg bg-[#151D30] border border-[#1F2A44]/60"
      />
    ))}
  </div>
);

export const CardSkeleton = ({ count = 5 }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="h-24 animate-pulse rounded-xl bg-[#151D30] border border-[#1F2A44]"
      />
    ))}
  </div>
);
