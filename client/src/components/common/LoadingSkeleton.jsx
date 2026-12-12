export const LoadingSkeleton = ({ rows = 4, className = '' }) => (
  <div className={`space-y-3 ${className}`}>
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="h-12 w-full animate-pulse rounded-2xl bg-[#17181C] border border-white/[0.06]"
      />
    ))}
  </div>
);

export const CardSkeleton = ({ count = 4 }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="h-28 animate-pulse rounded-[22px] bg-[#17181C] border border-white/[0.06]"
      />
    ))}
  </div>
);
