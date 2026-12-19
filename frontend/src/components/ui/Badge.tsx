import type { ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/utils/cn';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'critical';

export interface BadgeProps {
  tone?: BadgeTone;
  withIcon?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-secondary text-ink-muted border-line',
  primary: 'bg-primary/10 text-primary border-primary/25',
  success: 'bg-status-success/10 text-status-success border-status-success/30',
  warning: 'bg-status-warning/15 text-status-warning border-status-warning/35',
  danger: 'bg-status-danger/10 text-status-danger border-status-danger/30',
  critical: 'bg-status-danger/20 text-status-danger border-status-danger/50 font-semibold',
  info: 'bg-status-info/10 text-status-info border-status-info/30',
};

function defaultIcon(tone: BadgeTone) {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'danger':
      return <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'critical':
      return <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'info':
      return <Info className="h-3.5 w-3.5" aria-hidden="true" />;
    default:
      return null;
  }
}

export function Badge({ tone = 'neutral', withIcon = true, icon, children, className }: BadgeProps) {
  const renderedIcon = icon ?? (withIcon ? defaultIcon(tone) : null);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5',
        toneClasses[tone],
        className
      )}
    >
      {renderedIcon}
      <span>{children}</span>
    </span>
  );
}
