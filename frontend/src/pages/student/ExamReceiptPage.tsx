import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { extractApiError } from '@/services/api';
import { fetchSessionReceipt } from '@/services/sessionService';

export function ExamReceiptPage() {
  const { sessionId } = useParams();
  const { user, logout } = useAuth();
  const [receipt, setReceipt] = useState<{
    id: string;
    attemptNumber: number;
    status: string;
    startedAt: string;
    submittedAt: string | null;
    receiptCode: string | null;
    examination: { title: string; course: { code: string; title: string } };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    fetchSessionReceipt(sessionId)
      .then(setReceipt)
      .catch((err) => setError(extractApiError(err).message))
      .finally(() => setLoading(false));
  }, [sessionId]);

  return (
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer title="Submission Receipt" subtitle="Keep this confirmation reference for your examination records." maxWidthClass="max-w-2xl">
        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading receipt..." /></div>
        ) : error || !receipt ? (
          <ErrorState message={error ?? 'Receipt not found'} />
        ) : (
          <Card>
            <div className="flex flex-col items-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-status-success/15 text-status-success">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 className="m-0 font-display text-xl font-bold text-ink">
                {receipt.examination.title}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {receipt.examination.course.code} — {receipt.examination.course.title}
              </p>
              <div className="mt-4">
                <Badge tone="success">{receipt.status.replace('_', ' ')}</Badge>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-line pt-5 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-ink-muted">Receipt Reference</dt><dd className="m-0 font-mono font-semibold text-primary">{receipt.receiptCode ?? receipt.id}</dd></div>
              <div><dt className="text-xs text-ink-muted">Attempt Number</dt><dd className="m-0 font-semibold text-ink tabular-nums">#{receipt.attemptNumber}</dd></div>
              <div><dt className="text-xs text-ink-muted">Started At</dt><dd className="m-0 text-ink tabular-nums">{new Date(receipt.startedAt).toLocaleString()}</dd></div>
              <div><dt className="text-xs text-ink-muted">Submitted At</dt><dd className="m-0 text-ink tabular-nums">{receipt.submittedAt ? new Date(receipt.submittedAt).toLocaleString() : '—'}</dd></div>
            </dl>

            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link to="/student/dashboard"><Button>Back to Dashboard</Button></Link>
              <Link to="/student/results"><Button variant="outline">View Published Results</Button></Link>
            </div>
          </Card>
        )}
      </PageContainer>
    </StudentLayout>
  );
}
