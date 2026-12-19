import type { QuestionDifficulty, QuestionType } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { assertFacultyAssigned, hasRole } from '../middleware/ownership.js';
import type { AuthenticatedUser } from '../types/auth.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEvent } from './audit.service.js';

async function loadCourseWithFaculty(courseId: number) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { facultyAssignments: { select: { facultyId: true } } },
  });
  if (!course) {
    throw new ApiError(404, 'COURSE_NOT_FOUND', 'Course not found');
  }
  return course;
}

export async function listQuestions(
  user: AuthenticatedUser,
  filters: { courseId?: number; type?: QuestionType; difficulty?: QuestionDifficulty; search?: string }
) {
  const assignedCourseIds = hasRole(user, 'ADMIN')
    ? undefined
    : (
        await prisma.facultyAssignment.findMany({
          where: { facultyId: user.id },
          select: { courseId: true },
        })
      ).map((fa) => fa.courseId);

  if (filters.courseId && assignedCourseIds && !assignedCourseIds.includes(filters.courseId)) {
    throw new ApiError(403, 'FORBIDDEN', 'You are not assigned to this course');
  }

  return prisma.question.findMany({
    where: {
      isActive: true,
      ...(filters.courseId
        ? { courseId: filters.courseId }
        : assignedCourseIds
          ? { courseId: { in: assignedCourseIds } }
          : {}),
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.difficulty ? { difficulty: filters.difficulty } : {}),
      ...(filters.search ? { prompt: { contains: filters.search } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      course: { select: { id: true, code: true, title: true } },
      options: { orderBy: { displayOrder: 'asc' } },
    },
  });
}

export async function createQuestion(
  input: {
    courseId: number;
    type: QuestionType;
    prompt: string;
    marks: number;
    negativeMarks: number;
    difficulty: QuestionDifficulty;
    topic?: string;
    explanation?: string;
    options: Array<{ optionText: string; isCorrect: boolean; displayOrder: number }>;
  },
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  const course = await loadCourseWithFaculty(input.courseId);
  assertFacultyAssigned(
    actor,
    course.facultyAssignments.map((fa) => fa.facultyId)
  );

  const created = await prisma.question.create({
    data: {
      courseId: input.courseId,
      createdById: actor.id,
      type: input.type,
      prompt: input.prompt,
      marks: input.marks,
      negativeMarks: input.negativeMarks,
      difficulty: input.difficulty,
      topic: input.topic ?? null,
      explanation: input.explanation ?? null,
      options: {
        create: input.options.map((opt, idx) => ({
          optionText: opt.optionText,
          isCorrect: opt.isCorrect,
          displayOrder: opt.displayOrder ?? idx,
        })),
      },
    },
    include: { options: { orderBy: { displayOrder: 'asc' } } },
  });

  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'QUESTION_CREATED',
    resourceType: 'question',
    resourceId: String(created.id),
    status: 'SUCCESS',
    ipAddress,
    details: { courseId: input.courseId, type: input.type },
  }).catch(() => {});

  return created;
}

export async function deleteQuestion(
  questionId: number,
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: { course: { include: { facultyAssignments: { select: { facultyId: true } } } } },
  });
  if (!question) {
    throw new ApiError(404, 'QUESTION_NOT_FOUND', 'Question not found');
  }
  assertFacultyAssigned(
    actor,
    question.course.facultyAssignments.map((fa) => fa.facultyId)
  );

  await prisma.question.update({ where: { id: questionId }, data: { isActive: false } });
  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'QUESTION_ARCHIVED',
    resourceType: 'question',
    resourceId: String(questionId),
    status: 'SUCCESS',
    ipAddress,
  }).catch(() => {});
}
