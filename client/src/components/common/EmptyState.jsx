export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-[#131418] px-6 py-10 text-center">
    {Icon && (
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#202227] border border-white/[0.08] text-zinc-400">
        <Icon className="h-5 w-5" />
      </div>
    )}
    <h3 className="text-sm font-semibold text-zinc-200">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-xs text-zinc-400">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
