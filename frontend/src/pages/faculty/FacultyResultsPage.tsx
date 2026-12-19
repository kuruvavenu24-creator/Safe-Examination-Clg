import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { api, extractApiError } from '@/services/api';

interface ManagedResult {
  id: number;
  sessionId: string;
  attemptNumber: number;
  finalScore: number;
  maxScore: number;
  percentage: number;
  gradeStatus: string;
  publishedAt: string | null;
  student: { fullName: string; email: string };
  examination: { id: number; title: string; resultsPublished: boolean; course: { code: string } };
  session: { isFlagged: boolean; tabWarningCount: number; receiptCode: string | null };
}

export function FacultyResultsPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const [results, setResults] = useState<ManagedResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ data: ManagedResult[] }>('/results');
      setResults(data.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const togglePublish = async (examId: number, publish: boolean) => {
    try {
      await api.post('/results/publish', { examinationId: examId, publish });
      pushToast({ title: publish ? 'Results published' : 'Results unpublished', tone: 'success' });
      await loadData();
    } catch (err) {
      pushToast({ title: 'Action failed', message: extractApiError(err).message, tone: 'danger' });
    }
  };

  const columns: TableColumn<ManagedResult>[] = [
    { key: 'student', header: 'Student', render: (r) => <div><p className="m-0 font-semibold text-ink">{r.student.fullName}</p><p className="m-0 text-xs text-ink-muted">{r.student.email}</p></div> },
    { key: 'exam', header: 'Exam', render: (r) => `${r.examination.course.code}: ${r.examination.title}` },
    { key: 'score', header: 'Score', align: 'right', render: (r) => <span className="tabular-nums font-medium">{Number(r.finalScore)} / {Number(r.maxScore)} ({Number(r.percentage).toFixed(1)}%)</span> },
    { key: 'review', header: 'Review', render: (r) => r.session.isFlagged ? <Badge tone="warning">Flagged ({r.session.tabWarningCount} strikes)</Badge> : <Badge tone="success">Clear</Badge> },
    { key: 'pub', header: 'Publication', render: (r) => <Badge tone={r.publishedAt ? 'success' : 'neutral'}>{r.publishedAt ? 'Published' : 'Draft'}</Badge> },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <Button size="sm" variant="outline" onClick={() => void togglePublish(r.examination.id, !r.examination.resultsPublished)}>
          {r.examination.resultsPublished ? 'Unpublish Exam' : 'Publish Exam'}
        </Button>
      ),
    },
  ];

  return (
    <FacultyLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer title="Results Management" subtitle="Review scores and flagged sessions before publishing results to students.">
        {error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : (
          <DataTable
            columns={columns}
            rows={results}
            rowKey={(r) => r.id}
            isLoading={loading}
            emptyState={<EmptyState icon={<Award className="h-6 w-6" />} title="No submissions yet" description="Results appear automatically once students submit examinations." />}
          />
        )}
      </PageContainer>
    </FacultyLayout>
  );
}
