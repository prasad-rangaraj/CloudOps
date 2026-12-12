import { useEffect } from 'react';
import { X } from 'lucide-react';

export const Modal = ({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-2xl' }) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 dark:bg-black/75 backdrop-blur-md">
      <div
        className={`w-full ${maxWidth} rounded-[24px] border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#17181C] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-start justify-between border-b border-black/[0.07] dark:border-white/[0.07] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white tracking-tight">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#F2F2F7] dark:bg-[#22242A] p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-[#E5E5EA] dark:hover:bg-[#2E3139] hover:text-zinc-900 dark:hover:text-white transition"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};
