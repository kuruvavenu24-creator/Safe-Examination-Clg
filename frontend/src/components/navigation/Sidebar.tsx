import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  badge?: string;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export interface SidebarProps {
  portalLabel: string;
  sections: NavSection[];
  footer?: ReactNode;
  onNavigate?: () => void;
}

export function Sidebar({ portalLabel, sections, footer, onNavigate }: SidebarProps) {
  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary text-white shadow-sm">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="m-0 truncate font-display text-base font-bold text-ink">SafeExam</p>
          <p className="m-0 truncate text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            {portalLabel}
          </p>
        </div>
      </div>

      <nav aria-label={`${portalLabel} navigation`} className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {sections.map((section, idx) => (
          <div key={section.title ?? `section-${idx}`}>
            {section.title && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {section.title}
              </p>
            )}
            <ul className="m-0 list-none space-y-1 p-0">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'se-focus-ring flex items-center justify-between gap-2.5 rounded-control px-3 py-2 text-sm font-medium transition-colors duration-150',
                        isActive
                          ? 'bg-primary/12 text-primary'
                          : 'text-ink-muted hover:bg-secondary hover:text-ink'
                      )
                    }
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="shrink-0" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-ink tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {footer && <div className="border-t border-line px-4 py-3.5">{footer}</div>}
    </div>
  );
}
