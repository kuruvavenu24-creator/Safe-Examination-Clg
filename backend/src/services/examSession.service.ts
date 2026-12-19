import crypto from 'node:crypto';
import { Prisma, SessionStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import type { AuthenticatedUser } from '../types/auth.js';
import { ApiError } from '../utils/apiError.js';
import {
  evaluateAnswerScore,
  seededShuffle,
  toStudentQuestionDto,
} from '../utils/examSecurity.js';
import { recordAuditEvent } from './audit.service.js';

function generateReceiptCode(): string {
  return `SE-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

export async function finalizeSessionAttempt(
  sessionId: string,
  studentId: number,
  targetStatus: SessionStatus,
  ipAddress?: string | null
) {
  const now = new Date();

  const finalized = await prisma.$transaction(async (tx) => {
    // Atomic status transition guard guarantees duplicate submissions never succeed twice.
    const updateResult = await tx.examinationSession.updateMany({
      where: {
        id: sessionId,
        studentId,
        status: SessionStatus.IN_PROGRESS,
      },
      data: {
        status: targetStatus,
        isActiveLock: null,
        submittedAt: now,
        screenShareActive: false,
        receiptCode: generateReceiptCode(),
      },
    });

    if (updateResult.count === 0) {
      const existing = await tx.examinationSession.findUnique({
        where: { id: sessionId },
        select: { id: true, studentId: true, status: true, receiptCode: true, submittedAt: true },
      });
      if (!existing) {
        throw new ApiError(404, 'SESSION_NOT_FOUND', 'Examination session not found');
      }
      if (existing.studentId !== studentId) {
        throw new ApiError(403, 'FORBIDDEN', 'Cannot submit another student session');
      }
      throw new ApiError(409, 'ALREADY_SUBMITTED', 'Examination session has already been submitted', {
        receiptCode: existing.receiptCode,
        submittedAt: existing.submittedAt,
        status: existing.status,
      });
    }

    const session = await tx.examinationSession.findUniqueOrThrow({
      where: { id: sessionId },
      include: {
        examination: {
          include: {
            questionPaper: {
              include: {
                question: {
                  include: { options: true },
                },
              },
            },
          },
        },
        answers: true,
      },
    });

    const answersByQuestion = new Map(session.answers.map((a) => [a.questionId, a]));
    let rawScore = 0;
    let negativeDeduction = 0;
    let maxScore = 0;
    let hasPendingDescriptive = false;

    for (const item of session.examination.questionPaper) {
      const q = item.question;
      const qMarks = Number(item.marksOverride ?? q.marks);
      maxScore += qMarks;

      const ans = answersByQuestion.get(q.id);
      const selectedIds = Array.isArray(ans?.selectedOptionIdsJson)
        ? (ans!.selectedOptionIdsJson as number[])
        : [];
      const correctIds = q.options.filter((o) => o.isCorrect).map((o) => o.id);

      const evaluated = evaluateAnswerScore({
        type: q.type,
        marks: qMarks,
        negativeMarks: Number(q.negativeMarks),
        examNegativeRatio: Number(session.examination.negativeMarkingRatio),
        correctOptionIds: correctIds,
        selectedOptionIds: selectedIds,
        descriptiveMarksAwarded: ans?.marksAwarded !== null && ans?.marksAwarded !== undefined ? Number(ans.marksAwarded) : null,
      });

      rawScore += evaluated.rawEarned;
      negativeDeduction += evaluated.negativeDeducted;
      if (evaluated.pendingManual) {
        hasPendingDescriptive = true;
      }
    }

    const finalScore = Math.max(0, Number((rawScore - negativeDeduction).toFixed(2)));
    const percentage = maxScore > 0 ? Number(((finalScore / maxScore) * 100).toFixed(2)) : 0;
    const passingMarks = Number(session.examination.passingMarks);
    const gradeStatus = hasPendingDescriptive
      ? 'PENDING_EVALUATION'
      : finalScore >= passingMarks
        ? 'PASS'
        : 'FAIL';

    const result = await tx.examinationResult.create({
      data: {
        examinationId: session.examinationId,
        sessionId: session.id,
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

    return {
      sessionId: session.id,
      status: session.status,
      submittedAt: session.submittedAt,
      receiptCode: session.receiptCode,
      attemptNumber: session.attemptNumber,
      resultId: result.id,
    };
  });

  await recordAuditEvent({
    actorId: studentId,
    actorRole: 'STUDENT',
    action: targetStatus === 'AUTO_SUBMITTED' ? 'EXAM_AUTO_SUBMITTED' : 'EXAM_SUBMITTED',
    resourceType: 'examination_session',
    resourceId: sessionId,
    status: 'SUCCESS',
    ipAddress,
    details: { receiptCode: finalized.receiptCode },
  }).catch(() => {});

  return finalized;
}

export async function startOrResumeExamSession(
  examinationId: number,
  student: AuthenticatedUser,
  meta: { ipAddress?: string | null; userAgent?: string | null }
) {
  const exam = await prisma.examination.findUnique({
    where: { id: examinationId },
    include: {
      questionPaper: {
        orderBy: { questionOrder: 'asc' },
        include: {
          question: {
            include: { options: { orderBy: { displayOrder: 'asc' } } },
          },
        },
      },
      students: {
        where: { studentId: student.id, isEligible: true },
        select: { id: true },
      },
    },
  });

  if (!exam) {
    throw new ApiError(404, 'EXAM_NOT_FOUND', 'Examination not found');
  }
  if (exam.students.length === 0) {
    throw new ApiError(403, 'NOT_ELIGIBLE', 'You are not assigned to this examination');
  }
  if (exam.status !== 'ACTIVE' && exam.status !== 'SCHEDULED') {
    throw new ApiError(400, 'EXAM_NOT_OPEN', 'Examination is not currently available');
  }

  const now = new Date();
  if (now.getTime() < exam.startTime.getTime()) {
    throw new ApiError(400, 'EXAM_NOT_STARTED', 'Examination has not started yet');
  }
  if (now.getTime() > exam.endTime.getTime()) {
    throw new ApiError(400, 'EXAM_WINDOW_CLOSED', 'Examination schedule window has closed');
  }

  const activeSession = await prisma.examinationSession.findFirst({
    where: { examinationId, studentId: student.id, status: 'IN_PROGRESS' },
  });

  if (activeSession) {
    if (now.getTime() >= activeSession.serverDeadlineAt.getTime()) {
      const auto = await finalizeSessionAttempt(
        activeSession.id,
        student.id,
        SessionStatus.AUTO_SUBMITTED,
        meta.ipAddress
      );
      throw new ApiError(409, 'SESSION_EXPIRED_SUBMITTED', 'Examination deadline passed; attempt was auto-submitted.', auto);
    }

    await prisma.examinationSession.update({
      where: { id: activeSession.id },
      data: {
        lastHeartbeatAt: now,
        latestIpAddress: meta.ipAddress?.slice(0, 64) ?? activeSession.latestIpAddress,
        latestUserAgent: meta.userAgent?.slice(0, 512) ?? activeSession.latestUserAgent,
      },
    });
    return activeSession;
  }

  const completedCount = await prisma.examinationSession.count({
    where: { examinationId, studentId: student.id },
  });
  if (completedCount >= exam.maxAttempts) {
    throw new ApiError(403, 'MAX_ATTEMPTS_REACHED', `Maximum allowed attempts (${exam.maxAttempts}) reached`);
  }

  const attemptNumber = completedCount + 1;
  const seedBase = `${examinationId}:${student.id}:${attemptNumber}:${crypto.randomUUID()}`;
  const orderedQuestions = exam.randomizeQuestions
    ? seededShuffle(exam.questionPaper, `${seedBase}:q`)
    : exam.questionPaper;
  const questionOrder = orderedQuestions.map((item) => item.questionId);
  const optionOrderMap: Record<string, number[]> = {};

  for (const item of orderedQuestions) {
    const optIds = item.question.options.map((opt) => opt.id);
    optionOrderMap[String(item.questionId)] = exam.randomizeOptions
      ? seededShuffle(optIds, `${seedBase}:opt:${item.questionId}`)
      : optIds;
  }

  const durationDeadline = new Date(now.getTime() + exam.durationMinutes * 60_000);
  const serverDeadlineAt =
    durationDeadline.getTime() < exam.endTime.getTime() ? durationDeadline : exam.endTime;

  try {
    const created = await prisma.examinationSession.create({
      data: {
        examinationId,
        studentId: student.id,
        attemptNumber,
        isActiveLock: true,
        status: 'IN_PROGRESS',
        startedAt: now,
        serverDeadlineAt,
        lastHeartbeatAt: now,
        questionOrderJson: questionOrder as Prisma.InputJsonValue,
        optionOrderJson: optionOrderMap as Prisma.InputJsonValue,
        initialIpAddress: meta.ipAddress?.slice(0, 64) ?? null,
        initialUserAgent: meta.userAgent?.slice(0, 512) ?? null,
        latestIpAddress: meta.ipAddress?.slice(0, 64) ?? null,
        latestUserAgent: meta.userAgent?.slice(0, 512) ?? null,
      },
    });

    await recordAuditEvent({
      actorId: student.id,
      actorRole: 'STUDENT',
      action: 'EXAM_SESSION_STARTED',
      resourceType: 'examination_session',
      resourceId: created.id,
      status: 'SUCCESS',
      ipAddress: meta.ipAddress,
      details: { examinationId, attemptNumber },
    }).catch(() => {});

    return created;
  } catch (err) {
    // Handle concurrent double-click race hitting UNIQUE(examination_id, student_id, is_active_lock).
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const winner = await prisma.examinationSession.findFirst({
        where: { examinationId, studentId: student.id, status: 'IN_PROGRESS' },
      });
      if (winner) {
        return winner;
      }
    }
    throw err;
  }
}

export async function getStudentSessionWorkspace(sessionId: string, studentId: number) {
  const session = await prisma.examinationSession.findUnique({
    where: { id: sessionId },
    include: {
      examination: {
        include: {
          course: { select: { id: true, code: true, title: true } },
          monitoringPolicy: true,
          questionPaper: {
            include: {
              question: {
                select: {
                  id: true,
                  type: true,
                  prompt: true,
                  marks: true,
                  difficulty: true,
                  topic: true,
                  options: {
                    select: {
                      id: true,
                      optionText: true,
                      displayOrder: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      answers: {
        select: {
          questionId: true,
          selectedOptionIdsJson: true,
          descriptiveText: true,
          isMarkedForReview: true,
          savedAt: true,
        },
      },
    },
  });

  if (!session) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'Examination session not found');
  }
  if (session.studentId !== studentId) {
    throw new ApiError(403, 'FORBIDDEN', 'You cannot access another student session');
  }

  const nowMs = Date.now();
  const remainingSeconds = Math.max(0, Math.floor((session.serverDeadlineAt.getTime() - nowMs) / 1000));

  if (session.status === 'IN_PROGRESS' && remainingSeconds === 0) {
    const auto = await finalizeSessionAttempt(session.id, studentId, SessionStatus.AUTO_SUBMITTED);
    return {
      expiredAutoSubmitted: true,
      receipt: auto,
      remainingSeconds: 0,
      questions: [],
      answers: [],
    };
  }

  const qOrder = (session.questionOrderJson as number[]) ?? [];
  const optOrderMap = (session.optionOrderJson as Record<string, number[]>) ?? {};
  const paperMap = new Map(session.examination.questionPaper.map((p) => [p.questionId, p]));

  const sanitizedQuestions = qOrder
    .map((qId) => paperMap.get(qId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) =>
      toStudentQuestionDto(
        {
          id: p.question.id,
          type: p.question.type,
          prompt: p.question.prompt,
          marks: p.marksOverride ?? p.question.marks,
          difficulty: p.question.difficulty,
          topic: p.question.topic,
          options: p.question.options,
        },
        optOrderMap[String(p.questionId)]
      )
    );

  return {
    sessionId: session.id,
    examinationId: session.examinationId,
    examTitle: session.examination.title,
    course: session.examination.course,
    status: session.status,
    attemptNumber: session.attemptNumber,
    serverDeadlineAt: session.serverDeadlineAt,
    serverNow: new Date(nowMs),
    remainingSeconds,
    tabWarningCount: session.tabWarningCount,
    isFlagged: session.isFlagged,
    monitoringPolicy: session.examination.monitoringPolicy,
    questions: sanitizedQuestions,
    answers: session.answers,
    receiptCode: session.receiptCode,
    submittedAt: session.submittedAt,
  };
}

export async function saveStudentAnswer(
  sessionId: string,
  studentId: number,
  input: {
    questionId: number;
    selectedOptionIds?: number[];
    descriptiveText?: string | null;
    isMarkedForReview?: boolean;
  }
) {
  const session = await prisma.examinationSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      examinationId: true,
      studentId: true,
      status: true,
      serverDeadlineAt: true,
    },
  });

  if (!session) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'Examination session not found');
  }
  if (session.studentId !== studentId) {
    throw new ApiError(403, 'FORBIDDEN', 'Cannot save answer to another student session');
  }
  if (session.status !== 'IN_PROGRESS') {
    throw new ApiError(409, 'SESSION_CLOSED', 'This session is read-only after submission');
  }
  if (Date.now() > session.serverDeadlineAt.getTime()) {
    await finalizeSessionAttempt(sessionId, studentId, SessionStatus.AUTO_SUBMITTED);
    throw new ApiError(409, 'DEADLINE_PASSED', 'Server deadline reached; examination was auto-submitted');
  }

  const paperItem = await prisma.questionPaper.findUnique({
    where: {
      examinationId_questionId: {
        examinationId: session.examinationId,
        questionId: input.questionId,
      },
    },
    select: { id: true },
  });
  if (!paperItem) {
    throw new ApiError(400, 'QUESTION_NOT_IN_EXAM', 'Question does not belong to this examination');
  }

  const saved = await prisma.studentAnswer.upsert({
    where: { sessionId_questionId: { sessionId, questionId: input.questionId } },
    update: {
      ...(input.selectedOptionIds !== undefined
        ? { selectedOptionIdsJson: input.selectedOptionIds as Prisma.InputJsonValue }
        : {}),
      ...(input.descriptiveText !== undefined ? { descriptiveText: input.descriptiveText } : {}),
      ...(input.isMarkedForReview !== undefined ? { isMarkedForReview: input.isMarkedForReview } : {}),
    },
    create: {
      sessionId,
      questionId: input.questionId,
      selectedOptionIdsJson: (input.selectedOptionIds ?? []) as Prisma.InputJsonValue,
      descriptiveText: input.descriptiveText ?? null,
      isMarkedForReview: input.isMarkedForReview ?? false,
    },
    select: {
      questionId: true,
      selectedOptionIdsJson: true,
      descriptiveText: true,
      isMarkedForReview: true,
      savedAt: true,
    },
  });

  await prisma.examinationSession.update({
    where: { id: sessionId },
    data: { lastHeartbeatAt: new Date() },
  });

  return saved;
}

export async function getStudentSessionReceipt(sessionId: string, studentId: number) {
  const session = await prisma.examinationSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      studentId: true,
      attemptNumber: true,
      status: true,
      startedAt: true,
      submittedAt: true,
      receiptCode: true,
      examination: { select: { id: true, title: true, course: { select: { code: true, title: true } } } },
    },
  });
  if (!session) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'Session not found');
  }
  if (session.studentId !== studentId) {
    throw new ApiError(403, 'FORBIDDEN', 'Cannot view another student receipt');
  }
  return session;
}
