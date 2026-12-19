export type QuestionType = 'MCQ' | 'MULTI_SELECT' | 'DESCRIPTIVE';
export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type ExaminationStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type SessionStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED' | 'EXPIRED';

export interface DepartmentItem {
  id: number;
  code: string;
  name: string;
  headUserId: number | null;
  _count?: { users: number; courses: number };
}

export interface CourseItem {
  id: number;
  code: string;
  title: string;
  description?: string | null;
  semester: string;
  department: { id: number; code: string; name: string };
  _count?: { enrollments: number; examinations: number; questions?: number };
}

export interface QuestionOptionItem {
  id?: number;
  optionText: string;
  isCorrect?: boolean;
  displayOrder?: number;
}

export interface QuestionItem {
  id: number;
  courseId: number;
  type: QuestionType;
  prompt: string;
  marks: number;
  negativeMarks?: number;
  difficulty: QuestionDifficulty;
  topic?: string | null;
  explanation?: string | null;
  course?: { id: number; code: string; title: string };
  options: QuestionOptionItem[];
}

export interface MonitoringPolicySummary {
  id?: number;
  name?: string;
  proctoringEnabled: boolean;
  captureIntervalSec: number;
  requireFullscreen?: boolean;
  tabSwitchLimit?: number;
  trackCopyPaste?: boolean;
  retentionDays?: number;
}

export interface ExaminationItem {
  id: number;
  title: string;
  description?: string | null;
  instructions?: string | null;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  negativeMarkingRatio: number;
  maxAttempts: number;
  status: ExaminationStatus;
  resultsPublished: boolean;
  course: { id: number; code: string; title: string };
  monitoringPolicy?: MonitoringPolicySummary | null;
  _count?: { questionPaper: number; students?: number; sessions?: number };
  sessions?: Array<{
    id: string;
    attemptNumber: number;
    status: SessionStatus;
    startedAt: string;
    submittedAt?: string | null;
    serverDeadlineAt: string;
    receiptCode?: string | null;
  }>;
}
