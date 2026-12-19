import { api } from '@/services/api';
import type {
  CourseItem,
  DepartmentItem,
  ExaminationItem,
  QuestionDifficulty,
  QuestionItem,
  QuestionType,
} from '@/types/exam';

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function fetchDepartments(): Promise<DepartmentItem[]> {
  const { data } = await api.get<Envelope<DepartmentItem[]>>('/departments');
  return data.data;
}

export async function createDepartment(payload: { code: string; name: string }): Promise<DepartmentItem> {
  const { data } = await api.post<Envelope<DepartmentItem>>('/departments', payload);
  return data.data;
}

export async function fetchCourses(): Promise<CourseItem[]> {
  const { data } = await api.get<Envelope<CourseItem[]>>('/courses');
  return data.data;
}

export async function createCourse(payload: {
  code: string;
  title: string;
  description?: string;
  departmentId: number;
  semester: string;
}): Promise<CourseItem> {
  const { data } = await api.post<Envelope<CourseItem>>('/courses', payload);
  return data.data;
}

export async function fetchCourseStudents(courseId: number) {
  const { data } = await api.get<
    Envelope<Array<{ id: number; fullName: string; email: string; status: string; enrolledAt: string }>>
  >(`/courses/${courseId}/students`);
  return data.data;
}

export async function enrollStudents(courseId: number, studentIds: number[]) {
  const { data } = await api.post<Envelope<{ courseId: number; enrolledCount: number }>>(
    `/courses/${courseId}/enrollments`,
    { studentIds }
  );
  return data.data;
}

export async function fetchQuestions(params?: {
  courseId?: number;
  type?: QuestionType;
  difficulty?: QuestionDifficulty;
  search?: string;
}): Promise<QuestionItem[]> {
  const { data } = await api.get<Envelope<QuestionItem[]>>('/questions', { params });
  return data.data;
}

export async function createQuestion(payload: {
  courseId: number;
  type: QuestionType;
  prompt: string;
  marks: number;
  negativeMarks: number;
  difficulty: QuestionDifficulty;
  topic?: string;
  explanation?: string;
  options: Array<{ optionText: string; isCorrect: boolean; displayOrder: number }>;
}): Promise<QuestionItem> {
  const { data } = await api.post<Envelope<QuestionItem>>('/questions', payload);
  return data.data;
}

export async function archiveQuestion(id: number): Promise<void> {
  await api.delete(`/questions/${id}`);
}

export async function fetchExaminations(): Promise<ExaminationItem[]> {
  const { data } = await api.get<Envelope<ExaminationItem[]>>('/examinations');
  return data.data;
}

export async function fetchExaminationById(id: number): Promise<ExaminationItem> {
  const { data } = await api.get<Envelope<ExaminationItem>>(`/examinations/${id}`);
  return data.data;
}

export async function createExamination(payload: Record<string, unknown>): Promise<ExaminationItem> {
  const { data } = await api.post<Envelope<ExaminationItem>>('/examinations', payload);
  return data.data;
}

export async function updateExamination(
  id: number,
  payload: Record<string, unknown>
): Promise<ExaminationItem> {
  const { data } = await api.patch<Envelope<ExaminationItem>>(`/examinations/${id}`, payload);
  return data.data;
}

export async function updateExaminationPaper(
  examId: number,
  items: Array<{ questionId: number; questionOrder: number; marksOverride?: number | null }>
) {
  const { data } = await api.put<Envelope<{ examinationId: number; questionCount: number }>>(
    `/examinations/${examId}/paper`,
    { items }
  );
  return data.data;
}

export async function assignExamStudents(examId: number, studentIds: number[]) {
  const { data } = await api.post<Envelope<{ examinationId: number; assignedCount: number }>>(
    `/examinations/${examId}/students`,
    { studentIds }
  );
  return data.data;
}
