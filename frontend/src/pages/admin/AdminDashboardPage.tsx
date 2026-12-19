import { useEffect, useState } from 'react';
import { Activity, BookOpen, ClipboardList, FileWarning, FolderLock, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { ResponsiveGrid } from '@/components/layout/ResponsiveGrid';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/contexts/AuthContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { api, extractApiError } from '@/services/api';

interface HealthPayload {
  status: string;
  uptimeSeconds: number;
  memoryUsageMb: number;
  metrics: {
    users: number;
    courses: number;
    exams: number;
    activeSessions: number;
    openIncidents: number;
    evidenceCount: number;
  };
  timestamp: string;
}

export function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ data: HealthPayload }>('/admin/health');
      setHealth(data.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  return (
    <FacultyLayout mode="admin" userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Administration Overview"
        subtitle="Platform metrics, academic structure, and operational health."
      >
        {loading ? (
          <ResponsiveGrid columns={3}><CardSkeleton /><CardSkeleton /><CardSkeleton /></ResponsiveGrid>
        ) : error || !health ? (
          <ErrorState message={error ?? 'Unavailable'} onRetry={() => void loadData()} />
        ) : (
          <div className="space-y-6">
            <ResponsiveGrid columns={3}>
              <StatCard label="Registered Users" value={health.metrics.users} icon={<Users className="h-5 w-5" />} tone="primary" />
              <StatCard label="Courses" value={health.metrics.courses} icon={<BookOpen className="h-5 w-5" />} tone="primary" />
              <StatCard label="Examinations" value={health.metrics.exams} helper={`${health.metrics.activeSessions} in progress`} icon={<ClipboardList className="h-5 w-5" />} tone="success" />
              <StatCard label="Open Incidents" value={health.metrics.openIncidents} icon={<FileWarning className="h-5 w-5" />} tone="warning" />
              <StatCard label="Digital Evidence Items" value={health.metrics.evidenceCount} icon={<FolderLock className="h-5 w-5" />} tone="primary" />
              <StatCard label="Memory (RSS)" value={`${health.memoryUsageMb} MB`} helper={`Uptime: ${health.uptimeSeconds}s`} icon={<Activity className="h-5 w-5" />} tone="success" />
            </ResponsiveGrid>

            <Card title="Security Views" subtitle="Audit logs and incidents open in the dedicated dark Security theme." headerAction={<Badge tone="info">Backend Scoped</Badge>}>
              <div className="flex flex-wrap gap-3 text-sm">
                <Link to="/admin/audit-logs" className="font-medium text-primary hover:underline">Open Global Audit Logs →</Link>
                <Link to="/admin/incidents" className="font-medium text-primary hover:underline">Open Incident Overview →</Link>
              </div>
            </Card>
          </div>
        )}
      </PageContainer>
    </FacultyLayout>
  );
}
