import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  children: ReactNode;
  heightClass?: string;
}

export function ChartCard({
  title,
  subtitle,
  headerAction,
  children,
  heightClass = 'h-64',
}: ChartCardProps) {
  return (
    <Card title={title} subtitle={subtitle} headerAction={headerAction}>
      <div className={heightClass}>{children}</div>
    </Card>
  );
}
