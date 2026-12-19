import { useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { extractApiError } from '@/services/api';
import { fetchExaminations } from '@/services/examService';
import type { ExaminationItem } from '@/types/exam';

export function StudentExamsPage() {
  const { user, logout } = useAuth();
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

  return (
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Available Examinations"
        subtitle="Review exam schedules, monitoring policies, and remaining attempts before starting."
      >
        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading examinations..." /></div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : exams.length === 0 ? (
          <EmptyState icon={<ClipboardList className="h-6 w-6" />} title="No examinations assigned" description="Assigned exams will appear here when scheduled by faculty." />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {exams.map((exam) => {
              const attemptsUsed = exam.sessions?.length ?? 0;
              const activeSession = exam.sessions?.find((s) => s.status === 'IN_PROGRESS');
              return (
                <Card
                  key={exam.id}
                  title={exam.title}
                  subtitle={`${exam.course.code} — ${exam.course.title}`}
                  headerAction={<Badge tone={exam.status === 'ACTIVE' ? 'success' : 'info'}>{exam.status}</Badge>}
                >
                  <div className="grid grid-cols-2 gap-3 text-xs text-ink-muted sm:grid-cols-4">
                    <div><span className="block">Duration</span><strong className="text-ink tabular-nums">{exam.durationMinutes} min</strong></div>
                    <div><span className="block">Total Marks</span><strong className="text-ink tabular-nums">{exam.totalMarks}</strong></div>
                    <div><span className="block">Questions</span><strong className="text-ink tabular-nums">{exam._count?.questionPaper ?? 0}</strong></div>
                    <div><span className="block">Attempts</span><strong className="text-ink tabular-nums">{attemptsUsed} / {exam.maxAttempts}</strong></div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <span className="text-xs text-ink-muted tabular-nums">
                      Window: {new Date(exam.startTime).toLocaleString()}
                    </span>
                    {activeSession ? (
                      <Link to={`/student/sessions/${activeSession.id}/workspace`}>
                        <Button size="sm">Resume Attempt</Button>
                      </Link>
                    ) : (
                      <Link to={`/student/examinations/${exam.id}/instructions`}>
                        <Button size="sm" variant="primary" disabled={attemptsUsed >= exam.maxAttempts}>
                          {attemptsUsed >= exam.maxAttempts ? 'Attempts used' : 'View Instructions'}
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </PageContainer>
    </StudentLayout>
  );
}
