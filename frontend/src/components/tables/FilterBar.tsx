import type { ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';

export interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  children?: ReactNode;
  onReset?: () => void;
}

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  children,
  onReset,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="w-full sm:max-w-xs">
        <Input
          type="search"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          leftIcon={<Search className="h-4 w-4" />}
          rightAdornment={
            searchValue ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="se-focus-ring rounded p-1 text-ink-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : undefined
          }
        />
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {children}
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="se-focus-ring rounded-control px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-secondary hover:text-ink"
          >
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
}
