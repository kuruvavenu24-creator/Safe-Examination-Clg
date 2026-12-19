import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useAuth } from '@/contexts/AuthContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { extractApiError } from '@/services/api';
import { fetchMyPublishedResults } from '@/services/sessionService';

interface ResultRow {
  id: number;
  attemptNumber: number;
  rawScore: number;
  negativeDeduction: number;
  finalScore: number;
  maxScore: number;
  percentage: number;
  gradeStatus: string;
  publishedAt: string;
  examination: { title: string; passingMarks: number; course: { code: string; title: string } };
}

export function StudentResultsPage() {
  const { user, logout } = useAuth();
  const [results, setResults] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      setResults(await fetchMyPublishedResults());
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const columns: TableColumn<ResultRow>[] = [
    { key: 'exam', header: 'Examination', render: (r) => <div><p className="m-0 font-semibold text-ink">{r.examination.title}</p><p className="m-0 text-xs text-ink-muted">{r.examination.course.code} • Attempt #{r.attemptNumber}</p></div> },
    { key: 'score', header: 'Score', align: 'right', render: (r) => <span className="font-semibold tabular-nums">{Number(r.finalScore)} / {Number(r.maxScore)}</span> },
    { key: 'pct', header: 'Percent', align: 'right', render: (r) => <span className="tabular-nums">{Number(r.percentage).toFixed(1)}%</span> },
    { key: 'status', header: 'Outcome', render: (r) => <Badge tone={r.gradeStatus === 'PASS' ? 'success' : r.gradeStatus === 'FAIL' ? 'danger' : 'warning'}>{r.gradeStatus.replace('_', ' ')}</Badge> },
    { key: 'published', header: 'Published', render: (r) => <span className="text-xs tabular-nums">{new Date(r.publishedAt).toLocaleDateString()}</span> },
  ];

  return (
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer title="Published Results" subtitle="Only results explicitly published by your faculty appear here.">
        {error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : (
          <DataTable
            columns={columns}
            rows={results}
            rowKey={(r) => r.id}
            isLoading={loading}
            emptyState={<EmptyState icon={<Award className="h-6 w-6" />} title="No published results yet" description="Unpublished scores remain hidden until faculty release them." />}
          />
        )}
      </PageContainer>
    </StudentLayout>
  );
}
