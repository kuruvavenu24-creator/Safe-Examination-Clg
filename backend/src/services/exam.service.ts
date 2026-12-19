import type { ExaminationStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { assertFacultyAssigned, hasRole } from '../middleware/ownership.js';
import type { AuthenticatedUser } from '../types/auth.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEvent } from './audit.service.js';

async function loadExamForManager(examId: number, user: AuthenticatedUser) {
  const exam = await prisma.examination.findUnique({
    where: { id: examId },
    include: {
      course: { include: { facultyAssignments: { select: { facultyId: true } } } },
    },
  });
  if (!exam) {
    throw new ApiError(404, 'EXAM_NOT_FOUND', 'Examination not found');
  }
  assertFacultyAssigned(
    user,
    exam.course.facultyAssignments.map((fa) => fa.facultyId)
  );
  return exam;
}

export async function listExaminationsForUser(user: AuthenticatedUser) {
  if (hasRole(user, 'ADMIN')) {
    return prisma.examination.findMany({
      orderBy: { startTime: 'desc' },
      include: {
        course: { select: { id: true, code: true, title: true } },
        monitoringPolicy: { select: { id: true, name: true, proctoringEnabled: true, captureIntervalSec: true } },
        _count: { select: { questionPaper: true, students: true, sessions: true } },
      },
    });
  }

  if (hasRole(user, 'FACULTY')) {
    return prisma.examination.findMany({
      where: { course: { facultyAssignments: { some: { facultyId: user.id } } } },
      orderBy: { startTime: 'desc' },
      include: {
        course: { select: { id: true, code: true, title: true } },
        monitoringPolicy: { select: { id: true, name: true, proctoringEnabled: true, captureIntervalSec: true } },
        _count: { select: { questionPaper: true, students: true, sessions: true } },
      },
    });
  }

  // Student projection never leaks paper answers or private instructor metadata.
  return prisma.examination.findMany({
    where: {
      status: { in: ['SCHEDULED', 'ACTIVE', 'COMPLETED'] },
      students: { some: { studentId: user.id, isEligible: true } },
    },
    orderBy: { startTime: 'asc' },
    select: {
      id: true,
      title: true,
      description: true,
      instructions: true,
      startTime: true,
      endTime: true,
      durationMinutes: true,
      totalMarks: true,
      passingMarks: true,
      negativeMarkingRatio: true,
      maxAttempts: true,
      status: true,
      resultsPublished: true,
      course: { select: { id: true, code: true, title: true } },
      monitoringPolicy: {
        select: {
          proctoringEnabled: true,
          captureIntervalSec: true,
          requireFullscreen: true,
          tabSwitchLimit: true,
          trackCopyPaste: true,
        },
      },
      _count: { select: { questionPaper: true } },
      sessions: {
        where: { studentId: user.id },
        orderBy: { attemptNumber: 'desc' },
        select: {
          id: true,
          attemptNumber: true,
          status: true,
          startedAt: true,
          submittedAt: true,
          serverDeadlineAt: true,
          receiptCode: true,
        },
      },
    },
  });
}

export async function getExaminationDetailForUser(examId: number, user: AuthenticatedUser) {
  if (hasRole(user, 'STUDENT') && !hasRole(user, 'FACULTY') && !hasRole(user, 'ADMIN')) {
    const exam = await prisma.examination.findFirst({
      where: {
        id: examId,
        students: { some: { studentId: user.id, isEligible: true } },
      },
      select: {
        id: true,
        title: true,
        description: true,
        instructions: true,
        startTime: true,
        endTime: true,
        durationMinutes: true,
        totalMarks: true,
        passingMarks: true,
        negativeMarkingRatio: true,
        maxAttempts: true,
        status: true,
        course: { select: { id: true, code: true, title: true } },
        monitoringPolicy: {
          select: {
            proctoringEnabled: true,
            captureIntervalSec: true,
            requireFullscreen: true,
            tabSwitchLimit: true,
            trackCopyPaste: true,
          },
        },
        _count: { select: { questionPaper: true } },
        sessions: {
          where: { studentId: user.id },
          orderBy: { attemptNumber: 'desc' },
          select: {
            id: true,
            attemptNumber: true,
            status: true,
            startedAt: true,
            serverDeadlineAt: true,
            submittedAt: true,
            receiptCode: true,
          },
        },
      },
    });
    if (!exam) {
      throw new ApiError(404, 'EXAM_NOT_FOUND', 'Examination not found or not assigned');
    }
    return exam;
  }

  await loadExamForManager(examId, user);
  return prisma.examination.findUnique({
    where: { id: examId },
    include: {
      course: { select: { id: true, code: true, title: true } },
      monitoringPolicy: true,
      questionPaper: {
        orderBy: { questionOrder: 'asc' },
        include: { question: { include: { options: { orderBy: { displayOrder: 'asc' } } } } },
      },
      students: {
        include: { student: { select: { id: true, fullName: true, email: true } } },
      },
    },
  });
}

export async function createExamination(
  input: {
    courseId: number;
    monitoringPolicyId?: number | null;
    title: string;
    description?: string;
    instructions?: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    totalMarks: number;
    passingMarks: number;
    negativeMarkingRatio: number;
    maxAttempts: number;
    randomizeQuestions: boolean;
    randomizeOptions: boolean;
  },
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  const course = await prisma.course.findUnique({
    where: { id: input.courseId },
    include: { facultyAssignments: { select: { facultyId: true } } },
  });
  if (!course) {
    throw new ApiError(404, 'COURSE_NOT_FOUND', 'Course not found');
  }
  assertFacultyAssigned(
    actor,
    course.facultyAssignments.map((fa) => fa.facultyId)
  );

  const created = await prisma.examination.create({
    data: {
      courseId: input.courseId,
      createdById: actor.id,
      monitoringPolicyId: input.monitoringPolicyId ?? null,
      title: input.title,
      description: input.description ?? null,
      instructions: input.instructions ?? null,
      startTime: new Date(input.startTime),
      endTime: new Date(input.endTime),
      durationMinutes: input.durationMinutes,
      totalMarks: input.totalMarks,
      passingMarks: input.passingMarks,
      negativeMarkingRatio: input.negativeMarkingRatio,
      maxAttempts: input.maxAttempts,
      randomizeQuestions: input.randomizeQuestions,
      randomizeOptions: input.randomizeOptions,
    },
  });

  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'EXAM_CREATED',
    resourceType: 'examination',
    resourceId: String(created.id),
    status: 'SUCCESS',
    ipAddress,
    details: { courseId: input.courseId, title: input.title },
  }).catch(() => {});

  return created;
}

export async function updateExamination(
  examId: number,
  input: {
    title?: string;
    description?: string;
    instructions?: string;
    startTime?: string;
    endTime?: string;
    durationMinutes?: number;
    totalMarks?: number;
    passingMarks?: number;
    negativeMarkingRatio?: number;
    maxAttempts?: number;
    randomizeQuestions?: boolean;
    randomizeOptions?: boolean;
    monitoringPolicyId?: number | null;
    status?: ExaminationStatus;
  },
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  await loadExamForManager(examId, actor);
  const updated = await prisma.examination.update({
    where: { id: examId },
    data: {
      ...input,
      ...(input.startTime ? { startTime: new Date(input.startTime) } : {}),
      ...(input.endTime ? { endTime: new Date(input.endTime) } : {}),
    },
  });

  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'EXAM_UPDATED',
    resourceType: 'examination',
    resourceId: String(examId),
    status: 'SUCCESS',
    ipAddress,
    details: { status: input.status },
  }).catch(() => {});

  return updated;
}

export async function attachQuestionsToExam(
  examId: number,
  items: Array<{ questionId: number; questionOrder: number; marksOverride?: number | null }>,
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  const exam = await loadExamForManager(examId, actor);
  const questionIds = items.map((i) => i.questionId);
  const matching = await prisma.question.findMany({
    where: { id: { in: questionIds }, courseId: exam.courseId, isActive: true },
    select: { id: true },
  });
  if (matching.length !== new Set(questionIds).size) {
    throw new ApiError(400, 'INVALID_QUESTIONS', 'All questions must be active and belong to the exam course');
  }

  await prisma.$transaction([
    prisma.questionPaper.deleteMany({ where: { examinationId: examId } }),
    prisma.questionPaper.createMany({
      data: items.map((item) => ({
        examinationId: examId,
        questionId: item.questionId,
        questionOrder: item.questionOrder,
        marksOverride: item.marksOverride ?? null,
      })),
    }),
  ]);

  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'EXAM_PAPER_UPDATED',
    resourceType: 'examination',
    resourceId: String(examId),
    status: 'SUCCESS',
    ipAddress,
    details: { questionCount: items.length },
  }).catch(() => {});

  return { examinationId: examId, questionCount: items.length };
}

export async function assignStudentsToExam(
  examId: number,
  studentIds: number[],
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  await loadExamForManager(examId, actor);
  const students = await prisma.user.findMany({
    where: {
      id: { in: studentIds },
      userRoles: { some: { role: { name: 'STUDENT' } } },
    },
    select: { id: true },
  });

  const result = await prisma.examinationStudent.createMany({
    data: students.map((s) => ({ examinationId: examId, studentId: s.id, isEligible: true })),
    skipDuplicates: true,
  });

  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'EXAM_STUDENTS_ASSIGNED',
    resourceType: 'examination',
    resourceId: String(examId),
    status: 'SUCCESS',
    ipAddress,
    details: { assignedCount: result.count },
  }).catch(() => {});

  return { examinationId: examId, assignedCount: result.count };
}
