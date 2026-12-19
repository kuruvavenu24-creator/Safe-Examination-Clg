import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <main
      data-theme="student"
      className="flex min-h-screen items-center justify-center se-bg-ambient p-4"
    >
      <div className="se-glass-panel w-full max-w-md bg-surface p-8 text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-primary"
        >
          <Compass className="h-7 w-7" />
        </div>
        <h1 className="m-0 font-display text-2xl font-bold text-ink">Page not found</h1>
        <p className="mt-2 text-sm text-ink-muted">
          The route you requested does not exist or may have moved.
        </p>
        <div className="mt-6">
          <Link to="/">
            <Button variant="primary">Back to home</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
