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
    <div
      style={{ backgroundColor: 'var(--apple-overlay)' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
    >
      <div
        className={`w-full ${maxWidth} rounded-[24px] cloud-popover max-h-[90vh] flex flex-col overflow-hidden`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-start justify-between border-b cloud-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold cloud-text tracking-tight">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs cloud-text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cloud-icon-btn h-8 w-8"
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
