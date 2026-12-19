import type { ReactNode } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  ClipboardList,
  History,
  LayoutDashboard,
  Settings,
  User,
} from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import type { NavSection } from '@/components/navigation/Sidebar';

const studentSections: NavSection[] = [
  {
    title: 'Academics',
    items: [
      { label: 'Dashboard', to: '/student/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
      { label: 'My Courses', to: '/student/courses', icon: <BookOpen className="h-4 w-4" /> },
      { label: 'Examinations', to: '/student/examinations', icon: <ClipboardList className="h-4 w-4" /> },
      { label: 'Exam History', to: '/student/history', icon: <History className="h-4 w-4" /> },
      { label: 'Results', to: '/student/results', icon: <Award className="h-4 w-4" /> },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Notifications', to: '/student/notifications', icon: <Bell className="h-4 w-4" /> },
      { label: 'Profile', to: '/student/profile', icon: <User className="h-4 w-4" /> },
      { label: 'Settings', to: '/student/settings', icon: <Settings className="h-4 w-4" /> },
    ],
  },
];

export function StudentLayout({
  userName,
  onLogout,
  children,
}: {
  userName?: string;
  onLogout?: () => void;
  children: ReactNode;
}) {
  return (
    <AppShell
      theme="student"
      portalLabel="Student Portal"
      sections={studentSections}
      userName={userName}
      userRole="Student"
      notificationsHref="/student/notifications"
      onLogout={onLogout}
    >
      {children}
    </AppShell>
  );
}
