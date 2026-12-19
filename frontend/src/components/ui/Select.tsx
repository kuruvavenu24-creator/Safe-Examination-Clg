import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ hasError = false, options, placeholder, className, ...rest }, ref) => (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        'se-focus-ring h-10 w-full rounded-control border bg-surface px-3 text-sm text-ink',
        'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60',
        hasError ? 'border-status-danger' : 'border-line hover:border-primary/50 focus:border-primary',
        className
      )}
      {...rest}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} disabled={opt.disabled}>
          {opt.label}
        </option>
      ))}
    </select>
  )
);

Select.displayName = 'Select';
