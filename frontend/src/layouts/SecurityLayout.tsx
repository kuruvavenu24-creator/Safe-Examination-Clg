import type { ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  FileSearch,
  FileWarning,
  FlaskConical,
  FolderLock,
  History,
  KeyRound,
  LayoutDashboard,
  Radio,
  ShieldCheck,
  UserX,
} from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import type { NavSection } from '@/components/navigation/Sidebar';

const securitySections: NavSection[] = [
  {
    title: 'Operations',
    items: [
      { label: 'SOC Dashboard', to: '/security/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
      { label: 'Live Event Feed', to: '/security/events', icon: <Radio className="h-4 w-4" /> },
      { label: 'Auth Anomalies', to: '/security/auth-analysis', icon: <KeyRound className="h-4 w-4" /> },
      { label: 'Suspicious Sessions', to: '/security/session-analysis', icon: <UserX className="h-4 w-4" /> },
    ],
  },
  {
    title: 'Forensics & Audit',
    items: [
      { label: 'Incidents', to: '/security/incidents', icon: <FileWarning className="h-4 w-4" /> },
      { label: 'Evidence Repository', to: '/security/evidence', icon: <FolderLock className="h-4 w-4" /> },
      { label: 'Integrity Verify', to: '/security/evidence/verify', icon: <ShieldCheck className="h-4 w-4" /> },
      { label: 'Access History', to: '/security/evidence/access-history', icon: <History className="h-4 w-4" /> },
      { label: 'Audit Chain Verify', to: '/security/audit-verification', icon: <FileSearch className="h-4 w-4" /> },
    ],
  },
  {
    title: 'Assurance',
    items: [
      { label: 'Security Testing Lab', to: '/security/testing-lab', icon: <FlaskConical className="h-4 w-4" /> },
      { label: 'Security Reports', to: '/security/reports', icon: <BarChart3 className="h-4 w-4" /> },
      { label: 'Audit Logs', to: '/admin/audit-logs', icon: <Activity className="h-4 w-4" /> },
    ],
  },
];

export function SecurityLayout({
  userName,
  userRole = 'Security Analyst',
  onLogout,
  children,
}: {
  userName?: string;
  userRole?: string;
  onLogout?: () => void;
  children: ReactNode;
}) {
  return (
    <AppShell
      theme="security"
      portalLabel="Security Operations Center"
      sections={securitySections}
      userName={userName}
      userRole={userRole}
      onLogout={onLogout}
    >
      {children}
    </AppShell>
  );
}
