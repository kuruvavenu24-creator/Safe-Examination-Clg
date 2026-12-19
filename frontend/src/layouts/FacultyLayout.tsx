import type { ReactNode } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CheckSquare,
  ClipboardList,
  Database,
  FileWarning,
  LayoutDashboard,
  Lock,
  MonitorCheck,
  ScrollText,
  Settings,
  Shield,
  Sliders,
  UserCheck,
  Users,
} from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import type { NavSection } from '@/components/navigation/Sidebar';

const facultySections: NavSection[] = [
  {
    title: 'Instruction',
    items: [
      { label: 'Dashboard', to: '/faculty/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
      { label: 'Courses', to: '/faculty/courses', icon: <BookOpen className="h-4 w-4" /> },
      { label: 'Students', to: '/faculty/students', icon: <Users className="h-4 w-4" /> },
      { label: 'Enrollments', to: '/faculty/enrollments', icon: <UserCheck className="h-4 w-4" /> },
    ],
  },
  {
    title: 'Assessments',
    items: [
      { label: 'Examinations', to: '/faculty/examinations', icon: <ClipboardList className="h-4 w-4" /> },
      { label: 'Question Bank', to: '/faculty/questions', icon: <Database className="h-4 w-4" /> },
      { label: 'Scheduling', to: '/faculty/scheduling', icon: <Calendar className="h-4 w-4" /> },
      { label: 'Live Monitoring', to: '/faculty/monitoring', icon: <MonitorCheck className="h-4 w-4" /> },
      { label: 'Evaluations', to: '/faculty/evaluations', icon: <CheckSquare className="h-4 w-4" /> },
      { label: 'Results', to: '/faculty/results', icon: <Award className="h-4 w-4" /> },
      { label: 'Reports', to: '/faculty/reports', icon: <BarChart3 className="h-4 w-4" /> },
    ],
  },
];

const adminManagementSections: NavSection[] = [
  {
    title: 'Administration',
    items: [
      { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
      { label: 'Users', to: '/admin/users', icon: <Users className="h-4 w-4" /> },
      { label: 'Roles', to: '/admin/roles', icon: <Shield className="h-4 w-4" /> },
      { label: 'Permissions', to: '/admin/permissions', icon: <Lock className="h-4 w-4" /> },
      { label: 'Departments', to: '/admin/departments', icon: <Building2 className="h-4 w-4" /> },
      { label: 'Monitoring Policies', to: '/admin/monitoring-policies', icon: <Sliders className="h-4 w-4" /> },
      { label: 'Settings', to: '/admin/settings', icon: <Settings className="h-4 w-4" /> },
      { label: 'Platform Health', to: '/admin/health', icon: <Activity className="h-4 w-4" /> },
    ],
  },
  {
    title: 'Security Views',
    items: [
      { label: 'Global Audit Logs', to: '/admin/audit-logs', icon: <ScrollText className="h-4 w-4" /> },
      { label: 'Incident Overview', to: '/admin/incidents', icon: <FileWarning className="h-4 w-4" /> },
    ],
  },
];

export function FacultyLayout({
  mode = 'faculty',
  userName,
  onLogout,
  children,
}: {
  mode?: 'faculty' | 'admin';
  userName?: string;
  onLogout?: () => void;
  children: ReactNode;
}) {
  const isAdmin = mode === 'admin';
  return (
    <AppShell
      theme="faculty"
      portalLabel={isAdmin ? 'Admin Management' : 'Faculty Portal'}
      sections={isAdmin ? adminManagementSections : facultySections}
      userName={userName}
      userRole={isAdmin ? 'Administrator' : 'Faculty'}
      onLogout={onLogout}
    >
      {children}
    </AppShell>
  );
}
