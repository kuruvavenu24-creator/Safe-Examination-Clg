import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leftIcon?: ReactNode;
  rightAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ hasError = false, leftIcon, rightAdornment, className, ...rest }, ref) => {
    const fieldClasses = cn(
      'se-focus-ring h-10 w-full rounded-control border bg-surface text-sm text-ink placeholder:text-ink-muted/80',
      'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60',
      hasError ? 'border-status-danger' : 'border-line hover:border-primary/50 focus:border-primary',
      leftIcon ? 'pl-9' : 'pl-3',
      rightAdornment ? 'pr-10' : 'pr-3',
      className
    );

    if (!leftIcon && !rightAdornment) {
      return (
        <input
          ref={ref}
          aria-invalid={hasError || undefined}
          className={fieldClasses}
          {...rest}
        />
      );
    }

    return (
      <div className="relative w-full">
        {leftIcon && (
          <span
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          aria-invalid={hasError || undefined}
          className={fieldClasses}
          {...rest}
        />
        {rightAdornment && (
          <span className="absolute inset-y-0 right-2 flex items-center">{rightAdornment}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
