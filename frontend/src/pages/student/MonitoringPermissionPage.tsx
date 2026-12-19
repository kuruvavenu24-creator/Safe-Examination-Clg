import { useEffect, useState } from 'react';
import { MonitorCheck, ShieldAlert } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { useProctoringStream } from '@/contexts/ProctoringStreamContext';
import { useToast } from '@/contexts/ToastContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { extractApiError } from '@/services/api';
import { fetchExaminationById } from '@/services/examService';
import { startExamSession } from '@/services/sessionService';
import type { ExaminationItem } from '@/types/exam';

export function MonitoringPermissionPage() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const { status, errorMessage, requestPermission } = useProctoringStream();
  const [exam, setExam] = useState<ExaminationItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!examId) return;
    fetchExaminationById(Number(examId))
      .then(setExam)
      .catch((err) => setError(extractApiError(err).message))
      .finally(() => setLoading(false));
  }, [examId]);

  const requiresCapture = Boolean(exam?.monitoringPolicy?.proctoringEnabled);

  const handleStartExam = async () => {
    if (!exam) return;
    setStarting(true);
    try {
      const session = await startExamSession(exam.id);
      navigate(`/student/sessions/${session.id}/workspace`, { replace: true });
    } catch (err) {
      pushToast({ title: 'Unable to start examination', message: extractApiError(err).message, tone: 'danger' });
    } finally {
      setStarting(false);
    }
  };

  return (
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Monitoring Permission & Consent"
        subtitle="Explicit browser consent is required before permission-based screen capture begins."
        maxWidthClass="max-w-3xl"
      >
        {loading ? (
          <div className="py-12 text-center"><Spinner label="Checking examination policy..." /></div>
        ) : error || !exam ? (
          <ErrorState message={error ?? 'Examination not found'} />
        ) : (
          <div className="space-y-5">
            <Card
              title="What SafeExam Captures (and Cannot Capture)"
              headerAction={
                <Badge tone={status === 'active' ? 'success' : status === 'denied' || status === 'revoked' ? 'danger' : 'info'}>
                  {status === 'active' ? 'Permission granted' : requiresCapture ? 'Permission required' : 'Optional'}
                </Badge>
              }
            >
              <ul className="m-0 space-y-2 pl-5 text-sm text-ink-muted">
                <li>Only the screen, window, or browser tab <strong>you explicitly choose</strong> is shared via the browser Screen Capture API.</li>
                <li>SafeExam never silently records your desktop or monitors unrelated applications.</li>
                <li>Frames are captured every {exam.monitoringPolicy?.captureIntervalSec ?? 5}s, stored privately with SHA-256 integrity hashes, and stopped when you submit or revoke access.</li>
                <li>Browser tab/focus warnings and copy/paste event types (never clipboard text) are logged for human faculty review only.</li>
              </ul>

              {errorMessage && (
                <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-control border border-status-danger/35 bg-status-danger/10 p-3 text-xs text-status-danger">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {requiresCapture && status !== 'active' && (
                <div className="mt-5">
                  <Button
                    variant="secondary"
                    leftIcon={<MonitorCheck className="h-4 w-4" />}
                    onClick={() => void requestPermission()}
                  >
                    Grant Screen Sharing Permission
                  </Button>
                </div>
              )}
            </Card>

            <div className="flex flex-wrap justify-end gap-2.5">
              <Button variant="outline" onClick={() => navigate(`/student/examinations/${exam.id}/instructions`)}>
                Back
              </Button>
              <Button
                variant="primary"
                isLoading={starting}
                disabled={requiresCapture && status !== 'active'}
                onClick={() => void handleStartExam()}
              >
                Start Examination
              </Button>
            </div>
          </div>
        )}
      </PageContainer>
    </StudentLayout>
  );
}
