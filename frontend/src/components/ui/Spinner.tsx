import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Spinner({
  label = 'Loading...',
  size = 'md',
  className,
}: {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2 text-sm text-ink-muted', className)}
    >
      <Loader2 className={cn('animate-spin text-primary', sizeClass)} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
