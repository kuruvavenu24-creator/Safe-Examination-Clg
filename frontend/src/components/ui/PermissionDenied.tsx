import { ShieldOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export function PermissionDenied({
  message = 'You do not have permission to view this resource.',
  homeTo = '/',
}: {
  message?: string;
  homeTo?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-panel border border-line bg-surface px-6 py-14 text-center shadow-glass">
      <div
        aria-hidden="true"
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-status-danger/12 text-status-danger"
      >
        <ShieldOff className="h-7 w-7" />
      </div>
      <h2 className="m-0 font-display text-xl font-bold text-ink">Access denied</h2>
      <p className="mt-2 max-w-md text-sm text-ink-muted">{message}</p>
      <div className="mt-6">
        <Link to={homeTo}>
          <Button variant="primary">Return safely</Button>
        </Link>
      </div>
    </div>
  );
}
