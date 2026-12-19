import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-card border border-status-danger/35 bg-status-danger/5 px-6 py-10 text-center"
    >
      <div
        aria-hidden="true"
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-status-danger/15 text-status-danger"
      >
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="m-0 font-display text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-muted">{message}</p>
      {onRetry && (
        <div className="mt-5">
          <Button variant="outline" onClick={onRetry} leftIcon={<RotateCcw className="h-4 w-4" />}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
