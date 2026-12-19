import { useEffect, useState } from 'react';
import { Calendar, ClipboardList, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { extractApiError } from '@/services/api';
import { fetchExaminations, updateExamination } from '@/services/examService';
import type { ExaminationItem, ExaminationStatus } from '@/types/exam';

const statusTone: Record<ExaminationStatus, 'neutral' | 'info' | 'success' | 'warning' | 'primary'> = {
  DRAFT: 'neutral',
  SCHEDULED: 'info',
  ACTIVE: 'success',
  COMPLETED: 'primary',
  ARCHIVED: 'warning',
};

export function FacultyExaminationsPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const [exams, setExams] = useState<ExaminationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      setExams(await fetchExaminations());
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleStatus = async (examId: number, status: ExaminationStatus) => {
    try {
      await updateExamination(examId, { status });
      pushToast({ title: `Exam marked ${status}`, tone: 'success' });
      await loadData();
    } catch (err) {
      pushToast({ title: 'Update failed', message: extractApiError(err).message, tone: 'danger' });
    }
  };

  const columns: TableColumn<ExaminationItem>[] = [
    { key: 'title', header: 'Examination', render: (e) => <div><p className="m-0 font-semibold text-ink">{e.title}</p><p className="m-0 text-xs text-ink-muted">{e.course.code} — {e.course.title}</p></div> },
    { key: 'window', header: 'Schedule', render: (e) => <span className="text-xs tabular-nums">{new Date(e.startTime).toLocaleString()}</span> },
    { key: 'duration', header: 'Duration', align: 'right', render: (e) => <span className="tabular-nums">{e.durationMinutes} min</span> },
    { key: 'attempts', header: 'Max Attempts', align: 'center', render: (e) => <span className="tabular-nums">{e.maxAttempts}</span> },
    { key: 'questions', header: 'Questions', align: 'right', render: (e) => <span className="tabular-nums">{e._count?.questionPaper ?? 0}</span> },
    { key: 'status', header: 'Status', render: (e) => <Badge tone={statusTone[e.status]}>{e.status}</Badge> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (e) => (
        <div className="inline-flex flex-wrap justify-end gap-1.5">
          {e.status === 'DRAFT' && (
            <Button size="sm" variant="outline" leftIcon={<Calendar className="h-3.5 w-3.5" />} onClick={() => void handleStatus(e.id, 'SCHEDULED')}>
              Schedule
            </Button>
          )}
          {e.status === 'SCHEDULED' && (
            <Button size="sm" variant="primary" onClick={() => void handleStatus(e.id, 'ACTIVE')}>
              Activate
            </Button>
          )}
          <Link to={`/faculty/examinations/${e.id}/edit`}>
            <Button size="sm" variant="ghost">Manage</Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <FacultyLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Examinations"
        subtitle="Create, schedule, monitor, and publish examinations for your assigned courses."
        actions={
          <Link to="/faculty/examinations/create">
            <Button leftIcon={<Plus className="h-4 w-4" />}>Create Examination</Button>
          </Link>
        }
      >
        {error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : (
          <DataTable
            columns={columns}
            rows={exams}
            rowKey={(e) => e.id}
            isLoading={loading}
            emptyState={
              <EmptyState
                icon={<ClipboardList className="h-6 w-6" />}
                title="No examinations created"
                description="Use the examination wizard to schedule your first assessment."
              />
            }
          />
        )}
      </PageContainer>
    </FacultyLayout>
  );
}
