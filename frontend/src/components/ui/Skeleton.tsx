import { cn } from '@/utils/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-control bg-secondary', className)}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="se-glass-card space-y-3 p-5" aria-busy="true" aria-label="Loading content">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-7 w-16" />
      <Skeleton className="h-3 w-40" />
    </div>
  );
}
