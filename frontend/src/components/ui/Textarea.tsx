import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ hasError = false, className, rows = 4, ...rest }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={hasError || undefined}
      className={cn(
        'se-focus-ring w-full rounded-control border bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/80',
        'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60',
        hasError ? 'border-status-danger' : 'border-line hover:border-primary/50 focus:border-primary',
        className
      )}
      {...rest}
    />
  )
);

Textarea.displayName = 'Textarea';
