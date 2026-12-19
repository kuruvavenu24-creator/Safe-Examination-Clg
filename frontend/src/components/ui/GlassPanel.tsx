import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function GlassPanel({ children, className, ...rest }: GlassPanelProps) {
  return (
    <div className={cn('se-glass-panel p-5 sm:p-6', className)} {...rest}>
      {children}
    </div>
  );
}
