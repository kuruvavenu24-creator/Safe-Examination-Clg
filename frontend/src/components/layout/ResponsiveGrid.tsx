import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface ResponsiveGridProps {
  columns?: 2 | 3 | 4;
  gap?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  className?: string;
}

const columnClasses: Record<2 | 3 | 4, string> = {
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
};

const gapClasses: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'gap-3',
  md: 'gap-4 sm:gap-5',
  lg: 'gap-6',
};

export function ResponsiveGrid({
  columns = 4,
  gap = 'md',
  children,
  className,
}: ResponsiveGridProps) {
  return <div className={cn('grid', columnClasses[columns], gapClasses[gap], className)}>{children}</div>;
}
