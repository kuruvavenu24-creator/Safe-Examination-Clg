import { api } from '@/services/api';
import type { MonitoringPolicySummary, QuestionType, SessionStatus } from '@/types/exam';

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface StudentQuestion {
  id: number;
  type: QuestionType;
  prompt: string;
  marks: number;
  difficulty: string;
  topic: string | null;
  options: Array<{ id: number; optionText: string }>;
}

export interface SavedAnswer {
  questionId: number;
  selectedOptionIdsJson: number[] | null;
  descriptiveText: string | null;
  isMarkedForReview: boolean;
  savedAt: string;
}

export interface SessionWorkspaceData {
  sessionId: string;
  examinationId: number;
  examTitle: string;
  course: { id: number; code: string; title: string };
  status: SessionStatus;
  attemptNumber: number;
  serverDeadlineAt: string;
  serverNow: string;
  remainingSeconds: number;
  tabWarningCount: number;
  isFlagged: boolean;
  monitoringPolicy?: MonitoringPolicySummary | null;
  questions: StudentQuestion[];
  answers: SavedAnswer[];
  receiptCode?: string | null;
  submittedAt?: string | null;
  expiredAutoSubmitted?: boolean;
}

export async function fetchStudentDashboard() {
  const { data } = await api.get<
    Envelope<{
      coursesCount: number;
      upcomingExams: number;
      completedCount: number;
      resultsCount: number;
      unreadNotifications: number;
      history: Array<{
        id: string;
        attemptNumber: number;
        status: SessionStatus;
        startedAt: string;
        submittedAt: string | null;
        receiptCode: string | null;
        examination: { id: number; title: string; course: { code: string } };
      }>;
    }>
  >('/students/dashboard');
  return data.data;
}

export async function startExamSession(examinationId: number) {
  const { data } = await api.post<Envelope<{ id: string; examinationId: number; status: SessionStatus }>>(
    '/sessions',
    { examinationId }
  );
  return data.data;
}

export async function fetchSessionWorkspace(sessionId: string): Promise<SessionWorkspaceData> {
  const { data } = await api.get<Envelope<SessionWorkspaceData>>(`/sessions/${sessionId}`);
  return data.data;
}

export async function saveAnswer(
  sessionId: string,
  payload: {
    questionId: number;
    selectedOptionIds?: number[];
    descriptiveText?: string | null;
    isMarkedForReview?: boolean;
  }
) {
  const { data } = await api.put<Envelope<SavedAnswer>>(`/sessions/${sessionId}/answers`, payload);
  return data.data;
}

export async function submitExamSession(sessionId: string) {
  const { data } = await api.post<
    Envelope<{ sessionId: string; status: SessionStatus; submittedAt: string; receiptCode: string }>
  >(`/sessions/${sessionId}/submit`);
  return data.data;
}

export async function fetchSessionReceipt(sessionId: string) {
  const { data } = await api.get<
    Envelope<{
      id: string;
      attemptNumber: number;
      status: SessionStatus;
      startedAt: string;
      submittedAt: string | null;
      receiptCode: string | null;
      examination: { id: number; title: string; course: { code: string; title: string } };
    }>
  >(`/sessions/${sessionId}/receipt`);
  return data.data;
}

export async function fetchMyPublishedResults() {
  const { data } = await api.get<
    Envelope<
      Array<{
        id: number;
        examinationId: number;
        sessionId: string;
        attemptNumber: number;
        rawScore: number;
        negativeDeduction: number;
        finalScore: number;
        maxScore: number;
        percentage: number;
        gradeStatus: string;
        publishedAt: string;
        examination: { title: string; passingMarks: number; course: { code: string; title: string } };
      }>
    >
  >('/results/me');
  return data.data;
}

export async function fetchMyNotifications() {
  const { data } = await api.get<
    Envelope<
      Array<{
        id: number;
        title: string;
        message: string;
        category: string;
        linkUrl: string | null;
        isRead: boolean;
        createdAt: string;
      }>
    >
  >('/students/notifications');
  return data.data;
}
