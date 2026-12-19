import { useEffect, useState } from 'react';
import { Award, Bell, BookOpen, CheckCircle2, ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { ResponsiveGrid } from '@/components/layout/ResponsiveGrid';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/contexts/AuthContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { extractApiError } from '@/services/api';
import { fetchStudentDashboard } from '@/services/sessionService';

interface HistoryItem {
  id: string;
  attemptNumber: number;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  receiptCode: string | null;
  examination: { id: number; title: string; course: { code: string } };
}

export function StudentDashboardPage() {
  const { user, logout } = useAuth();
  const [data, setData] = useState<{
    coursesCount: number;
    upcomingExams: number;
    completedCount: number;
    resultsCount: number;
    unreadNotifications: number;
    history: HistoryItem[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchStudentDashboard());
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const columns: TableColumn<HistoryItem>[] = [
    {
      key: 'exam',
      header: 'Examination',
      render: (h) => (
        <div>
          <p className="m-0 font-semibold text-ink">{h.examination.title}</p>
          <p className="m-0 text-xs text-ink-muted">{h.examination.course.code} • Attempt #{h.attemptNumber}</p>
        </div>
      ),
    },
    { key: 'started', header: 'Started', render: (h) => <span className="text-xs tabular-nums">{new Date(h.startedAt).toLocaleString()}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (h) => (
        <Badge tone={h.status === 'IN_PROGRESS' ? 'warning' : 'success'}>
          {h.status.replace('_', ' ')}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (h) =>
        h.status === 'IN_PROGRESS' ? (
          <Link to={`/student/sessions/${h.id}/workspace`}>
            <Button size="sm">Resume</Button>
          </Link>
        ) : (
          <Link to={`/student/sessions/${h.id}/receipt`}>
            <Button size="sm" variant="outline">Receipt</Button>
          </Link>
        ),
    },
  ];

  return (
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title={`Welcome back${user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ''}`}
        subtitle="Track your enrolled courses, upcoming examinations, and published results."
        actions={
          <Link to="/student/examinations">
            <Button leftIcon={<ClipboardList className="h-4 w-4" />}>Available Exams</Button>
          </Link>
        }
      >
        {loading ? (
          <ResponsiveGrid columns={4}>
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </ResponsiveGrid>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : (
          <div className="space-y-6">
            <ResponsiveGrid columns={4}>
              <StatCard label="Enrolled Courses" value={data?.coursesCount ?? 0} icon={<BookOpen className="h-5 w-5" />} tone="primary" />
              <StatCard label="Assigned Exams" value={data?.upcomingExams ?? 0} icon={<ClipboardList className="h-5 w-5" />} tone="warning" />
              <StatCard label="Completed Attempts" value={data?.completedCount ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} tone="success" />
              <StatCard
                label="Published Results"
                value={data?.resultsCount ?? 0}
                helper={`${data?.unreadNotifications ?? 0} unread alerts`}
                icon={<Award className="h-5 w-5" />}
                tone="primary"
              />
            </ResponsiveGrid>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="se-section-heading m-0">Recent Examination Activity</h2>
                <Link to="/student/notifications" className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" /> Notifications
                </Link>
              </div>
              <DataTable
                columns={columns}
                rows={data?.history ?? []}
                rowKey={(h) => h.id}
                emptyState={
                  <EmptyState
                    icon={<ClipboardList className="h-6 w-6" />}
                    title="No examination attempts yet"
                    description="Check Available Examinations to review instructions and start an eligible assessment."
                  />
                }
              />
            </section>
          </div>
        )}
      </PageContainer>
    </StudentLayout>
  );
}
