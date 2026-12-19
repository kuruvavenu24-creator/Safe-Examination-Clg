import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  MonitorCheck,
  Save,
  Send,
  WifiOff,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { useProctoringStream } from '@/contexts/ProctoringStreamContext';
import { useToast } from '@/contexts/ToastContext';
import { api, extractApiError } from '@/services/api';
import {
  fetchSessionWorkspace,
  saveAnswer,
  submitExamSession,
  type SessionWorkspaceData,
} from '@/services/sessionService';
import { cn } from '@/utils/cn';

interface LocalAnswerState {
  selectedOptionIds: number[];
  descriptiveText: string;
  isMarkedForReview: boolean;
}

function formatTimer(totalSeconds: number) {
  const s = Math.max(0, totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function ExamWorkspacePage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { status: shareStatus, captureFrameBlob, stopCapture } = useProctoringStream();

  const [workspace, setWorkspace] = useState<SessionWorkspaceData | null>(null);
  const [answers, setAnswers] = useState<Record<number, LocalAnswerState>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [warningBanner, setWarningBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const lastTabEventRef = useRef<number>(0);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    fetchSessionWorkspace(sessionId)
      .then((data) => {
        if (data.expiredAutoSubmitted) {
          stopCapture();
          navigate(`/student/sessions/${sessionId}/receipt`, { replace: true });
          return;
        }
        setWorkspace(data);
        setRemainingSeconds(data.remainingSeconds);
        const initialMap: Record<number, LocalAnswerState> = {};
        for (const a of data.answers) {
          initialMap[a.questionId] = {
            selectedOptionIds: Array.isArray(a.selectedOptionIdsJson) ? a.selectedOptionIdsJson : [],
            descriptiveText: a.descriptiveText ?? '',
            isMarkedForReview: a.isMarkedForReview,
          };
        }
        setAnswers(initialMap);
      })
      .catch((err) => setError(extractApiError(err).message))
      .finally(() => setLoading(false));
  }, [sessionId, navigate, stopCapture]);

  const handleFinalSubmit = useCallback(async () => {
    if (!sessionId || submitting) return;
    setSubmitting(true);
    try {
      await submitExamSession(sessionId);
      stopCapture();
      navigate(`/student/sessions/${sessionId}/receipt`, { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err);
      if (apiErr.status === 409) {
        stopCapture();
        navigate(`/student/sessions/${sessionId}/receipt`, { replace: true });
        return;
      }
      pushToast({ title: 'Submission failed', message: apiErr.message, tone: 'danger' });
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }, [sessionId, submitting, stopCapture, navigate, pushToast]);

  // Countdown synced strictly against serverDeadlineAt returned from backend.
  useEffect(() => {
    if (!workspace || workspace.status !== 'IN_PROGRESS') return;
    const deadlineMs = new Date(workspace.serverDeadlineAt).getTime();
    const tick = window.setInterval(() => {
      const secs = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs === 0) {
        window.clearInterval(tick);
        void handleFinalSubmit();
      }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [workspace, handleFinalSubmit]);

  // Permission-based screenshot capture with bounded retry (3 attempts).
  useEffect(() => {
    if (!workspace?.monitoringPolicy?.proctoringEnabled || shareStatus !== 'active' || !sessionId) {
      return;
    }
    const intervalMs = (workspace.monitoringPolicy.captureIntervalSec || 5) * 1000;
    let cancelled = false;

    const uploadWithRetry = async (blob: Blob, attempt = 0) => {
      try {
        const formData = new FormData();
        formData.append('screenshot', blob, `capture-${Date.now()}.webp`);
        formData.append('sessionId', sessionId);
        formData.append('capturedAt', new Date().toISOString());
        await api.post('/screenshots', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } catch {
        if (!cancelled && attempt < 2) {
          window.setTimeout(() => void uploadWithRetry(blob, attempt + 1), 1500 * (attempt + 1));
        }
      }
    };

    const timer = window.setInterval(async () => {
      if (cancelled) return;
      const blob = await captureFrameBlob();
      if (blob) {
        void uploadWithRetry(blob);
      }
    }, intervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [workspace, shareStatus, sessionId, captureFrameBlob]);

  // Tab visibility, blur, fullscreen exit & copy/paste event logging (no clipboard text read).
  useEffect(() => {
    if (!sessionId || !workspace || workspace.status !== 'IN_PROGRESS') return;

    const reportTabSwitch = async (eventType: 'VISIBILITY_HIDDEN' | 'WINDOW_BLUR' | 'FULLSCREEN_EXIT') => {
      const now = Date.now();
      if (now - lastTabEventRef.current < 2000) return;
      lastTabEventRef.current = now;
      try {
        const { data } = await api.post<{ data?: { strikeNumber: number; message: string } }>(
          '/activity/tab-switch',
          { sessionId, eventType }
        );
        if (data?.data?.message) {
          setWarningBanner(data.data.message);
        }
      } catch {
        // Never interrupt exam writing if telemetry upload temporarily fails.
      }
    };

    const onVisibility = () => {
      if (document.hidden) void reportTabSwitch('VISIBILITY_HIDDEN');
    };
    const onBlur = () => void reportTabSwitch('WINDOW_BLUR');
    const onFullscreen = () => {
      if (!document.fullscreenElement) void reportTabSwitch('FULLSCREEN_EXIT');
    };

    const reportClipboardEvent = (eventType: 'COPY' | 'PASTE' | 'CUT' | 'CONTEXT_MENU') => {
      const currentQ = workspace.questions[currentIndex];
      void api
        .post('/activity/event', {
          sessionId,
          eventType,
          questionId: currentQ?.id,
        })
        .catch(() => {});
    };

    const onCopy = () => reportClipboardEvent('COPY');
    const onPaste = () => reportClipboardEvent('PASTE');
    const onCut = () => reportClipboardEvent('CUT');
    const onContext = () => reportClipboardEvent('CONTEXT_MENU');

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreen);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    document.addEventListener('cut', onCut);
    document.addEventListener('contextmenu', onContext);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('cut', onCut);
      document.removeEventListener('contextmenu', onContext);
    };
  }, [sessionId, workspace, currentIndex]);

  const persistAnswer = useCallback(
    (questionId: number, state: LocalAnswerState, debounceMs = 0) => {
      if (!sessionId) return;
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
      setSaveState('saving');

      const execute = async () => {
        try {
          await saveAnswer(sessionId, {
            questionId,
            selectedOptionIds: state.selectedOptionIds,
            descriptiveText: state.descriptiveText,
            isMarkedForReview: state.isMarkedForReview,
          });
          setSaveState('saved');
        } catch {
          setSaveState('offline');
        }
      };

      if (debounceMs > 0) {
        saveTimerRef.current = window.setTimeout(() => void execute(), debounceMs);
      } else {
        void execute();
      }
    },
    [sessionId]
  );

  const currentQuestion = workspace?.questions[currentIndex];
  const currentAnswer: LocalAnswerState = currentQuestion
    ? answers[currentQuestion.id] ?? {
        selectedOptionIds: [],
        descriptiveText: '',
        isMarkedForReview: false,
      }
    : { selectedOptionIds: [], descriptiveText: '', isMarkedForReview: false };

  const answeredCount = useMemo(() => {
    if (!workspace) return 0;
    return workspace.questions.filter((q) => {
      const a = answers[q.id];
      return a && (a.selectedOptionIds.length > 0 || a.descriptiveText.trim().length > 0);
    }).length;
  }, [workspace, answers]);

  if (loading) {
    return (
      <main data-theme="student" className="grid min-h-screen place-items-center bg-canvas">
        <Spinner label="Loading examination workspace..." size="lg" />
      </main>
    );
  }

  if (error || !workspace || !currentQuestion) {
    return (
      <main data-theme="student" className="grid min-h-screen place-items-center bg-canvas p-4">
        <div className="w-full max-w-lg">
          <ErrorState message={error ?? 'No questions available in this examination session.'} />
        </div>
      </main>
    );
  }

  const updateAnswer = (next: LocalAnswerState, debounceMs = 0) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: next }));
    persistAnswer(currentQuestion.id, next, debounceMs);
  };

  return (
    <div data-theme="student" className="min-h-screen bg-canvas text-ink">
      {/* Sticky header keeps timer and save feedback visible on mobile */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="m-0 truncate font-display text-base font-bold text-ink sm:text-lg">
              {workspace.examTitle}
            </h1>
            <p className="m-0 text-xs text-ink-muted">
              {workspace.course.code} • Attempt #{workspace.attemptNumber}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {workspace.monitoringPolicy?.proctoringEnabled && (
              <Badge tone={shareStatus === 'active' ? 'success' : 'warning'} icon={<MonitorCheck className="h-3.5 w-3.5" />}>
                {shareStatus === 'active' ? 'Monitoring Active' : 'Share Stopped'}
              </Badge>
            )}
            <Badge
              tone={saveState === 'offline' ? 'danger' : saveState === 'saved' ? 'success' : 'neutral'}
              icon={saveState === 'offline' ? <WifiOff className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            >
              {saveState === 'saving'
                ? 'Saving...'
                : saveState === 'saved'
                  ? 'Saved'
                  : saveState === 'offline'
                    ? 'Offline'
                    : 'Autosave On'}
            </Badge>
            <div
              aria-live="polite"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-control border px-3 py-1.5 text-sm font-bold tabular-nums',
                remainingSeconds < 300
                  ? 'border-status-danger/40 bg-status-danger/10 text-status-danger'
                  : 'border-line bg-secondary text-ink'
              )}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>
            <Button size="sm" variant="primary" leftIcon={<Send className="h-3.5 w-3.5" />} onClick={() => setConfirmOpen(true)}>
              Submit
            </Button>
          </div>
        </div>
      </header>

      {warningBanner && (
        <div role="alert" className="border-b border-status-warning/40 bg-status-warning/15 px-4 py-2.5 text-sm text-ink">
          <div className="mx-auto flex max-w-7xl items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-status-warning" aria-hidden="true" />
            <span>{warningBanner}</span>
          </div>
        </div>
      )}

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[1fr_280px] sm:px-6">
        <article className="se-glass-card bg-surface p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              Question {currentIndex + 1} of {workspace.questions.length}
            </span>
            <div className="flex items-center gap-2">
              <Badge tone="neutral" withIcon={false}>{currentQuestion.type}</Badge>
              <Badge tone="info" withIcon={false}>{currentQuestion.marks} marks</Badge>
            </div>
          </div>

          <h2 className="m-0 font-display text-lg font-semibold leading-relaxed text-ink">
            {currentQuestion.prompt}
          </h2>

          <div className="mt-6 space-y-3">
            {currentQuestion.type === 'DESCRIPTIVE' ? (
              <textarea
                aria-label="Descriptive answer"
                rows={8}
                value={currentAnswer.descriptiveText}
                onChange={(e) =>
                  updateAnswer({ ...currentAnswer, descriptiveText: e.target.value }, 700)
                }
                placeholder="Type your response clearly..."
                className="se-focus-ring w-full rounded-control border border-line bg-surface p-3.5 text-sm text-ink"
              />
            ) : (
              currentQuestion.options.map((opt) => {
                const isSelected = currentAnswer.selectedOptionIds.includes(opt.id);
                const isMulti = currentQuestion.type === 'MULTI_SELECT';
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-control border p-3.5 text-sm transition-colors',
                      isSelected
                        ? 'border-primary bg-primary/8 text-ink'
                        : 'border-line bg-surface hover:bg-secondary/60'
                    )}
                  >
                    <input
                      type={isMulti ? 'checkbox' : 'radio'}
                      name={`question-${currentQuestion.id}`}
                      checked={isSelected}
                      onChange={() => {
                        const nextIds = isMulti
                          ? isSelected
                            ? currentAnswer.selectedOptionIds.filter((id) => id !== opt.id)
                            : [...currentAnswer.selectedOptionIds, opt.id]
                          : [opt.id];
                        updateAnswer({ ...currentAnswer, selectedOptionIds: nextIds });
                      }}
                      className="mt-0.5 h-4 w-4 accent-primary"
                    />
                    <span>{opt.optionText}</span>
                  </label>
                );
              })
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <Button
              variant={currentAnswer.isMarkedForReview ? 'secondary' : 'outline'}
              size="sm"
              leftIcon={<Flag className="h-3.5 w-3.5" />}
              onClick={() =>
                updateAnswer({
                  ...currentAnswer,
                  isMarkedForReview: !currentAnswer.isMarkedForReview,
                })
              }
            >
              {currentAnswer.isMarkedForReview ? 'Marked for Review' : 'Mark for Review'}
            </Button>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Previous
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={currentIndex >= workspace.questions.length - 1}
                onClick={() => setCurrentIndex((prev) => Math.min(workspace.questions.length - 1, prev + 1))}
                rightIcon={<ChevronRight className="h-4 w-4" />}
              >
                Next
              </Button>
            </div>
          </div>
        </article>

        <aside className="se-glass-card h-fit bg-surface p-5">
          <h3 className="m-0 font-display text-sm font-semibold text-ink">Question Palette</h3>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {answeredCount} of {workspace.questions.length} answered
          </p>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {workspace.questions.map((q, idx) => {
              const a = answers[q.id];
              const isAnswered =
                a && (a.selectedOptionIds.length > 0 || a.descriptiveText.trim().length > 0);
              const isMarked = Boolean(a?.isMarkedForReview);
              const isCurrent = idx === currentIndex;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ''}${isMarked ? ', marked for review' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'se-focus-ring relative h-10 rounded-control border text-xs font-semibold tabular-nums transition-colors',
                    isCurrent
                      ? 'border-primary bg-primary text-white'
                      : isMarked
                        ? 'border-status-warning bg-status-warning/20 text-ink'
                        : isAnswered
                          ? 'border-status-success/50 bg-status-success/15 text-ink'
                          : 'border-line bg-surface text-ink-muted hover:bg-secondary'
                  )}
                >
                  {idx + 1}
                  {isMarked && <span className="sr-only"> (Review)</span>}
                </button>
              );
            })}
          </div>
          <div className="mt-5 space-y-1.5 border-t border-line pt-3 text-[11px] text-ink-muted">
            <p className="m-0 flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-status-success" /> Green border: Answered</p>
            <p className="m-0 flex items-center gap-1.5"><Flag className="h-3.5 w-3.5 text-status-warning" /> Amber fill: Marked for review</p>
          </div>
        </aside>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleFinalSubmit()}
        title="Submit Examination?"
        message={`You have answered ${answeredCount} of ${workspace.questions.length} questions. After submission, this attempt becomes read-only.`}
        confirmLabel="Submit Final Answers"
        isLoading={submitting}
      />
    </div>
  );
}
