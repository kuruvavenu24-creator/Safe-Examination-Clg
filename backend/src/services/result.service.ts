import { prisma } from '../config/prisma.js';
import { assertFacultyAssigned } from '../middleware/ownership.js';
import type { AuthenticatedUser } from '../types/auth.js';
import { ApiError } from '../utils/apiError.js';
import { evaluateAnswerScore } from '../utils/examSecurity.js';
import { recordAuditEvent } from './audit.service.js';

export async function listStudentPublishedResults(studentId: number) {
  return prisma.examinationResult.findMany({
    where: { studentId, publishedAt: { not: null } },
    orderBy: { publishedAt: 'desc' },
    select: {
      id: true,
      examinationId: true,
      sessionId: true,
      attemptNumber: true,
      rawScore: true,
      negativeDeduction: true,
      finalScore: true,
      maxScore: true,
      percentage: true,
      gradeStatus: true,
      publishedAt: true,
      examination: {
        select: {
          title: true,
          passingMarks: true,
          course: { select: { code: true, title: true } },
        },
      },
    },
  });
}

export async function listFacultyResults(user: AuthenticatedUser, examinationId?: number) {
  const isAdmin = user.roles.includes('ADMIN');
  return prisma.examinationResult.findMany({
    where: {
      ...(examinationId ? { examinationId } : {}),
      ...(isAdmin
        ? {}
        : {
            examination: {
              course: { facultyAssignments: { some: { facultyId: user.id } } },
            },
          }),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      student: { select: { id: true, fullName: true, email: true } },
      examination: { select: { id: true, title: true, resultsPublished: true, course: { select: { code: true } } } },
      session: { select: { status: true, isFlagged: true, flagReason: true, tabWarningCount: true, submittedAt: true, receiptCode: true } },
    },
  });
}

export async function evaluateDescriptiveAnswer(
  sessionId: string,
  questionId: number,
  marksAwarded: number,
  evaluatorComment: string | undefined,
  faculty: AuthenticatedUser,
  ipAddress?: string | null
) {
  const session = await prisma.examinationSession.findUnique({
    where: { id: sessionId },
    include: {
      examination: {
        include: {
          course: { include: { facultyAssignments: { select: { facultyId: true } } } },
          questionPaper: {
            include: { question: { include: { options: true } } },
          },
        },
      },
    },
  });
  if (!session) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'Examination session not found');
  }
  assertFacultyAssigned(
    faculty,
    session.examination.course.facultyAssignments.map((fa) => fa.facultyId)
  );

  const paperItem = session.examination.questionPaper.find((p) => p.questionId === questionId);
  if (!paperItem) {
    throw new ApiError(404, 'QUESTION_NOT_IN_EXAM', 'Question not found in this examination');
  }
  const maxMarks = Number(paperItem.marksOverride ?? paperItem.question.marks);
  if (marksAwarded > maxMarks) {
    throw new ApiError(400, 'MARKS_EXCEEDED', `Awarded marks cannot exceed ${maxMarks}`);
  }

  await prisma.$transaction(async (tx) => {
    await tx.studentAnswer.upsert({
      where: { sessionId_questionId: { sessionId, questionId } },
      update: {
        marksAwarded,
        evaluatorComment: evaluatorComment ?? null,
        evaluatedById: faculty.id,
      },
      create: {
        sessionId,
        questionId,
        marksAwarded,
        evaluatorComment: evaluatorComment ?? null,
        evaluatedById: faculty.id,
      },
    });

    const allAnswers = await tx.studentAnswer.findMany({ where: { sessionId } });
    const answerMap = new Map(allAnswers.map((a) => [a.questionId, a]));

    let rawScore = 0;
    let negativeDeduction = 0;
    let maxScore = 0;
    let hasPending = false;

    for (const p of session.examination.questionPaper) {
      const qMarks = Number(p.marksOverride ?? p.question.marks);
      maxScore += qMarks;
      const ans = answerMap.get(p.questionId);
      const res = evaluateAnswerScore({
        type: p.question.type,
        marks: qMarks,
        negativeMarks: Number(p.question.negativeMarks),
        examNegativeRatio: Number(session.examination.negativeMarkingRatio),
        correctOptionIds: p.question.options.filter((o) => o.isCorrect).map((o) => o.id),
        selectedOptionIds: Array.isArray(ans?.selectedOptionIdsJson)
          ? (ans!.selectedOptionIdsJson as number[])
          : [],
        descriptiveMarksAwarded:
          ans?.marksAwarded !== null && ans?.marksAwarded !== undefined ? Number(ans.marksAwarded) : null,
      });
      rawScore += res.rawEarned;
      negativeDeduction += res.negativeDeducted;
      if (res.pendingManual) hasPending = true;
    }

    const finalScore = Math.max(0, Number((rawScore - negativeDeduction).toFixed(2)));
    const percentage = maxScore > 0 ? Number(((finalScore / maxScore) * 100).toFixed(2)) : 0;
    const gradeStatus = hasPending
      ? 'PENDING_EVALUATION'
      : finalScore >= Number(session.examination.passingMarks)
        ? 'PASS'
        : 'FAIL';

    await tx.examinationResult.upsert({
      where: { sessionId },
      update: { rawScore, negativeDeduction, finalScore, maxScore, percentage, gradeStatus },
      create: {
        examinationId: session.examinationId,
        sessionId,
        studentId: session.studentId,
        attemptNumber: session.attemptNumber,
        rawScore,
        negativeDeduction,
        finalScore,
        maxScore,
        percentage,
        gradeStatus,
      },
    });
  });

  await recordAuditEvent({
    actorId: faculty.id,
    actorRole: faculty.roles[0],
    action: 'ANSWER_EVALUATED',
    resourceType: 'examination_session',
    resourceId: sessionId,
    status: 'SUCCESS',
    ipAddress,
    details: { questionId, marksAwarded },
  }).catch(() => {});

  return { sessionId, questionId, marksAwarded };
}

export async function publishExamResults(
  examinationId: number,
  publish: boolean,
  faculty: AuthenticatedUser,
  ipAddress?: string | null
) {
  const exam = await prisma.examination.findUnique({
    where: { id: examinationId },
    include: { course: { include: { facultyAssignments: { select: { facultyId: true } } } } },
  });
  if (!exam) {
    throw new ApiError(404, 'EXAM_NOT_FOUND', 'Examination not found');
  }
  assertFacultyAssigned(
    faculty,
    exam.course.facultyAssignments.map((fa) => fa.facultyId)
  );

  const now = publish ? new Date() : null;
  const [, updated] = await prisma.$transaction([
    prisma.examination.update({
      where: { id: examinationId },
      data: { resultsPublished: publish },
    }),
    prisma.examinationResult.updateMany({
      where: { examinationId },
      data: { publishedAt: now, publishedById: publish ? faculty.id : null },
    }),
  ]);

  await recordAuditEvent({
    actorId: faculty.id,
    actorRole: faculty.roles[0],
    action: publish ? 'RESULTS_PUBLISHED' : 'RESULTS_UNPUBLISHED',
    resourceType: 'examination',
    resourceId: String(examinationId),
    status: 'SUCCESS',
    ipAddress,
    details: { affectedResults: updated.count },
  }).catch(() => {});

  return { examinationId, published: publish, affectedResults: updated.count };
}
