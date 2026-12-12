import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({ page, totalPages, total, limit, onPageChange }) => {
  if (!total || totalPages <= 1) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.07] px-5 py-3.5 text-xs text-zinc-400">
      <span>
        Showing <strong className="text-zinc-200">{start}</strong>–
        <strong className="text-zinc-200">{end}</strong> of{' '}
        <strong className="text-zinc-200">{total}</strong> incidents
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#202227] px-3 py-1.5 text-zinc-200 hover:bg-[#2A2D35] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <span className="px-2 text-zinc-300">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#202227] px-3 py-1.5 text-zinc-200 hover:bg-[#2A2D35] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
