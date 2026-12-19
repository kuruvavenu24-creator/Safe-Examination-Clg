import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { ErrorState } from '@/components/ui/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { extractApiError } from '@/services/api';
import { fetchExaminationById } from '@/services/examService';
import type { ExaminationItem } from '@/types/exam';

export function ExamInstructionsPage() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [exam, setExam] = useState<ExaminationItem | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!examId) return;
    setLoading(true);
    fetchExaminationById(Number(examId))
      .then(setExam)
      .catch((err) => setError(extractApiError(err).message))
      .finally(() => setLoading(false));
  }, [examId]);

  return (
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer title="Examination Instructions" subtitle="Please read all policies carefully before proceeding." maxWidthClass="max-w-3xl">
        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading instructions..." /></div>
        ) : error || !exam ? (
          <ErrorState message={error ?? 'Examination not found'} />
        ) : (
          <div className="space-y-5">
            <Card title={exam.title} subtitle={`${exam.course.code} — ${exam.course.title}`} headerAction={<Badge tone="info">{exam.durationMinutes} min</Badge>}>
              <p className="m-0 whitespace-pre-line text-sm leading-relaxed text-ink">
                {exam.instructions || 'Answer all questions before the server-authoritative deadline expires. Saved answers persist automatically.'}
              </p>
            </Card>

            <Card title="Monitoring & Transparency Notice">
              <ul className="m-0 space-y-2 pl-5 text-sm text-ink-muted">
                <li>SafeExam uses server-authoritative timing; refreshing the page does not extend your deadline.</li>
                <li>Browser tab visibility changes, window blur, and fullscreen exits follow a 3-strike policy (Warning → Final Warning → Flagged for human faculty review).</li>
                <li>Copy, paste, and cut events inside this exam page are logged as event types only—<strong>clipboard contents are never collected</strong>.</li>
                <li>
                  {exam.monitoringPolicy?.proctoringEnabled
                    ? `Permission-based screen capture is enabled (${exam.monitoringPolicy.captureIntervalSec}s interval). You explicitly select what to share and can revoke permission at any time.`
                    : 'Screen capture proctoring is disabled for this examination.'}
                </li>
              </ul>
              <div className="mt-5 border-t border-line pt-4">
                <Checkbox
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  label="I have read and understood the examination instructions and monitoring disclosures."
                />
              </div>
            </Card>

            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => navigate('/student/examinations')}>Back</Button>
              <Button
                disabled={!accepted}
                leftIcon={<ShieldCheck className="h-4 w-4" />}
                onClick={() => navigate(`/student/examinations/${exam.id}/monitoring-setup`)}
              >
                Continue to Monitoring Setup
              </Button>
            </div>
          </div>
        )}
      </PageContainer>
    </StudentLayout>
  );
}
