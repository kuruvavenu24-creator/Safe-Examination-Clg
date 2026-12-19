import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: ReactNode;
  trend?: {
    label: string;
    direction: 'up' | 'down' | 'neutral';
  };
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

const iconToneClasses = {
  default: 'bg-secondary text-ink',
  primary: 'bg-primary/12 text-primary',
  success: 'bg-status-success/12 text-status-success',
  warning: 'bg-status-warning/15 text-status-warning',
  danger: 'bg-status-danger/12 text-status-danger',
};

export function StatCard({
  label,
  value,
  helper,
  icon,
  trend,
  tone = 'primary',
  className,
}: StatCardProps) {
  return (
    <article className={cn('se-glass-card flex items-start justify-between gap-4 p-5', className)}>
      <div className="min-w-0">
        <p className="m-0 text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</p>
        <p className="mt-2 mb-0 font-display text-2xl font-bold text-ink tabular-nums sm:text-[1.75rem]">
          {value}
        </p>
        {(helper || trend) && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            {trend && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-medium tabular-nums',
                  trend.direction === 'up' && 'text-status-success',
                  trend.direction === 'down' && 'text-status-danger'
                )}
              >
                {trend.direction === 'up' && <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                {trend.direction === 'down' && <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />}
                {trend.label}
              </span>
            )}
            {helper && <span>{helper}</span>}
          </div>
        )}
      </div>
      {icon && (
        <div
          aria-hidden="true"
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-control',
            iconToneClasses[tone]
          )}
        >
          {icon}
        </div>
      )}
    </article>
  );
}
