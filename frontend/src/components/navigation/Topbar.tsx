import type { ReactNode } from 'react';
import { Bell, LogOut, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export interface TopbarProps {
  portalLabel: string;
  userName?: string;
  userRole?: string;
  notificationsHref?: string;
  onOpenMobileMenu?: () => void;
  onLogout?: () => void;
  rightSlot?: ReactNode;
}

export function Topbar({
  portalLabel,
  userName = 'Guest User',
  userRole,
  notificationsHref,
  onOpenMobileMenu,
  onLogout,
  rightSlot,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="se-focus-ring rounded-control border border-line p-2 text-ink hover:bg-secondary lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <p className="m-0 truncate text-sm font-semibold text-ink">{portalLabel}</p>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {rightSlot}
        {notificationsHref && (
          <Link
            to={notificationsHref}
            aria-label="Notifications"
            className="se-focus-ring rounded-control border border-line p-2 text-ink-muted transition-colors hover:bg-secondary hover:text-ink"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
        <div className="hidden text-right sm:block">
          <p className="m-0 text-xs font-semibold text-ink">{userName}</p>
          {userRole && <p className="m-0 text-[11px] text-ink-muted">{userRole}</p>}
        </div>
        {onLogout && (
          <Button
            variant="outline"
            size="sm"
            onClick={onLogout}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
          >
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        )}
      </div>
    </header>
  );
}
