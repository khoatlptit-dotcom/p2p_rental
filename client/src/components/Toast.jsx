import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useContext } from 'react';
import { ToastContext } from '../contexts/ToastContext';

const TONE_STYLES = {
  success: 'console-card border-emerald-300 text-[var(--keyInk)]',
  error: 'console-card border-rose-400 text-rose-800',
  info: 'console-card text-[var(--keyInk)]',
};

const Toast = () => {
  const { toasts, removeToast } = useContext(ToastContext);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info;

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${TONE_STYLES[toast.type] || TONE_STYLES.info}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--burnt)]" aria-hidden="true" />
            <p className="flex-1 text-sm font-bold">{toast.message}</p>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Đóng thông báo"
              className="console-key h-6 w-6 opacity-80 hover:opacity-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default Toast;
