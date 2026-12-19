import { useState, type ReactNode } from 'react';
import { Sidebar, type NavSection } from '@/components/navigation/Sidebar';
import { Topbar } from '@/components/navigation/Topbar';
import { Drawer } from '@/components/ui/Drawer';
import type { PortalTheme } from '@/types/theme';

export interface AppShellProps {
  theme: PortalTheme;
  portalLabel: string;
  sections: NavSection[];
  userName?: string;
  userRole?: string;
  notificationsHref?: string;
  onLogout?: () => void;
  sidebarFooter?: ReactNode;
  topbarRightSlot?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  theme,
  portalLabel,
  sections,
  userName,
  userRole,
  notificationsHref,
  onLogout,
  sidebarFooter,
  topbarRightSlot,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div data-theme={theme} className="flex min-h-screen se-bg-ambient text-ink">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line lg:block">
        <Sidebar portalLabel={portalLabel} sections={sections} footer={sidebarFooter} />
      </aside>

      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="SafeExam"
        subtitle={portalLabel}
      >
        <div className="-mx-5 -my-4">
          <Sidebar
            portalLabel={portalLabel}
            sections={sections}
            footer={sidebarFooter}
            onNavigate={() => setMobileMenuOpen(false)}
          />
        </div>
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          portalLabel={portalLabel}
          userName={userName}
          userRole={userRole}
          notificationsHref={notificationsHref}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={onLogout}
          rightSlot={topbarRightSlot}
        />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
