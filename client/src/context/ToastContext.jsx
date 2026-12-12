import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, { type = 'info', duration = 4000 } = {}) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
  }, [removeToast]);

  const toast = {
    success: (msg) => addToast(msg, { type: 'success' }),
    error: (msg) => addToast(msg, { type: 'error', duration: 5000 }),
    info: (msg) => addToast(msg, { type: 'info' }),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((item) => {
          const Icon =
            item.type === 'success'
              ? CheckCircle2
              : item.type === 'error'
              ? AlertCircle
              : Info;
          const borderClass =
            item.type === 'success'
              ? 'border-emerald-500/30 bg-[#17181C]/95 backdrop-blur-xl'
              : item.type === 'error'
              ? 'border-[#EE3170]/40 bg-[#17181C]/95 backdrop-blur-xl'
              : 'border-white/[0.1] bg-[#17181C]/95 backdrop-blur-xl';
          const iconColor =
            item.type === 'success'
              ? 'text-emerald-400'
              : item.type === 'error'
              ? 'text-[#FF5C93]'
              : 'text-[#0A66FF]';

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${borderClass} px-4 py-3 shadow-xl text-sm text-zinc-100`}
            >
              <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${iconColor}`} />
              <span className="flex-1 leading-snug">{item.message}</span>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="text-zinc-400 hover:text-zinc-200"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
};
