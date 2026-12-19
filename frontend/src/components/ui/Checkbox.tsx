import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  description?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, id, className, ...rest }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <label
        htmlFor={inputId}
        className={cn('inline-flex cursor-pointer items-start gap-2.5 text-sm text-ink', className)}
      >
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="se-focus-ring mt-0.5 h-4 w-4 rounded border-line accent-primary"
          {...rest}
        />
        <span className="leading-snug">
          <span className="block font-medium">{label}</span>
          {description && <span className="block text-xs text-ink-muted">{description}</span>}
        </span>
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';
