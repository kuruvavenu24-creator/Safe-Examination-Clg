import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface PageContainerProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  breadcrumbs?: ReactNode;
  children: ReactNode;
  className?: string;
  maxWidthClass?: string;
}

export function PageContainer({
  title,
  subtitle,
  actions,
  breadcrumbs,
  children,
  className,
  maxWidthClass = 'max-w-7xl',
}: PageContainerProps) {
  return (
    <div className={cn('mx-auto w-full px-4 py-6 sm:px-6 lg:px-8', maxWidthClass, className)}>
      {breadcrumbs && <div className="mb-3">{breadcrumbs}</div>}
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="se-page-title m-0">{title}</h1>
          {subtitle && (
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
