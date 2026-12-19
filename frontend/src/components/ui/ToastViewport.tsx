import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast, type ToastTone } from '@/contexts/ToastContext';
import { cn } from '@/utils/cn';

const toneBorder: Record<ToastTone, string> = {
  info: 'border-l-4 border-l-status-info',
  success: 'border-l-4 border-l-status-success',
  warning: 'border-l-4 border-l-status-warning',
  danger: 'border-l-4 border-l-status-danger',
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className="h-4 w-4 text-status-success" aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4 text-status-warning" aria-hidden="true" />;
    case 'danger':
      return <AlertCircle className="h-4 w-4 text-status-danger" aria-hidden="true" />;
    default:
      return <Info className="h-4 w-4 text-status-info" aria-hidden="true" />;
  }
}

export function ToastViewport() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <section
      aria-label="Notifications"
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.tone === 'danger' ? 'alert' : 'status'}
          className={cn(
            'se-glass-panel pointer-events-auto flex items-start gap-3 bg-surface p-3.5 shadow-elevated',
            toneBorder[toast.tone]
          )}
        >
          <span className="mt-0.5 shrink-0">
            <ToastIcon tone={toast.tone} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="m-0 text-sm font-semibold text-ink">{toast.title}</p>
            {toast.message && <p className="mt-0.5 text-xs text-ink-muted">{toast.message}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label={`Dismiss notification: ${toast.title}`}
            className="se-focus-ring rounded p-1 text-ink-muted hover:bg-secondary hover:text-ink"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </section>
  );
}
