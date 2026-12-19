import { Award, BookOpen, CheckSquare, ClipboardList, MonitorCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { ResponsiveGrid } from '@/components/layout/ResponsiveGrid';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/contexts/AuthContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { api, extractApiError } from '@/services/api';

export function FacultyDashboardPage() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<{
    coursesCount: number;
    examsCount: number;
    activeSessions: number;
    flaggedSessions: number;
    pendingEvaluations: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ data: NonNullable<typeof stats> }>('/faculty/dashboard');
      setStats(data.data);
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
    <FacultyLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Faculty Dashboard"
        subtitle="Overview of your assigned courses, active exam sessions, and items awaiting human review."
        actions={
          <Link to="/faculty/examinations/create">
            <Button>Create Examination</Button>
          </Link>
        }
      >
        {loading ? (
          <ResponsiveGrid columns={4}><CardSkeleton /><CardSkeleton /><CardSkeleton /><CardSkeleton /></ResponsiveGrid>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : (
          <div className="space-y-6">
            <ResponsiveGrid columns={4}>
              <StatCard label="Assigned Courses" value={stats?.coursesCount ?? 0} icon={<BookOpen className="h-5 w-5" />} tone="primary" />
              <StatCard label="Examinations" value={stats?.examsCount ?? 0} icon={<ClipboardList className="h-5 w-5" />} tone="primary" />
              <StatCard label="Active Sessions" value={stats?.activeSessions ?? 0} icon={<MonitorCheck className="h-5 w-5" />} tone="success" />
              <StatCard label="Flagged For Review" value={stats?.flaggedSessions ?? 0} helper={`${stats?.pendingEvaluations ?? 0} pending evaluations`} icon={<CheckSquare className="h-5 w-5" />} tone="warning" />
            </ResponsiveGrid>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Card title="Question Bank" subtitle="MCQ, multi-select, and descriptive items.">
                <Link to="/faculty/questions"><Button variant="outline" size="sm">Open Bank</Button></Link>
              </Card>
              <Card title="Live Monitoring" subtitle="Review active sessions, strikes, and screenshots.">
                <Link to="/faculty/monitoring"><Button variant="outline" size="sm">Open Monitor</Button></Link>
              </Card>
              <Card title="Results & Publishing" subtitle="Evaluate answers and release verified marks.">
                <Link to="/faculty/results"><Button variant="outline" size="sm" leftIcon={<Award className="h-3.5 w-3.5" />}>Manage Results</Button></Link>
              </Card>
            </div>
          </div>
        )}
      </PageContainer>
    </FacultyLayout>
  );
}
