import { SessionStatus } from '@prisma/client';
import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import {
  finalizeSessionAttempt,
  getStudentSessionReceipt,
  getStudentSessionWorkspace,
  saveStudentAnswer,
  startOrResumeExamSession,
} from '../services/examSession.service.js';
import {
  evaluateDescriptiveAnswer,
  listFacultyResults,
  listStudentPublishedResults,
  publishExamResults,
} from '../services/result.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function postStartSession(req: Request, res: Response) {
  const { examinationId } = req.body as { examinationId: number };
  const session = await startOrResumeExamSession(examinationId, req.auth!.user, {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  });
  return sendSuccess(res, session, 'Examination session ready', 201);
}

export async function getSessionWorkspace(req: Request, res: Response) {
  const { sessionId } = res.locals.validated.params as { sessionId: string };
  const workspace = await getStudentSessionWorkspace(sessionId, req.auth!.user.id);
  return sendSuccess(res, workspace, 'Session workspace loaded');
}

export async function postSaveAnswer(req: Request, res: Response) {
  const { sessionId } = res.locals.validated.params as { sessionId: string };
  const saved = await saveStudentAnswer(sessionId, req.auth!.user.id, req.body);
  return sendSuccess(res, saved, 'Answer saved');
}

export async function postSubmitSession(req: Request, res: Response) {
  const { sessionId } = res.locals.validated.params as { sessionId: string };
  const receipt = await finalizeSessionAttempt(
    sessionId,
    req.auth!.user.id,
    SessionStatus.SUBMITTED,
    req.ip ?? null
  );
  return sendSuccess(res, receipt, 'Examination submitted successfully');
}

export async function getSessionReceipt(req: Request, res: Response) {
  const { sessionId } = res.locals.validated.params as { sessionId: string };
  return sendSuccess(
    res,
    await getStudentSessionReceipt(sessionId, req.auth!.user.id),
    'Submission receipt retrieved'
  );
}

export async function getMyResults(req: Request, res: Response) {
  return sendSuccess(res, await listStudentPublishedResults(req.auth!.user.id), 'Results retrieved');
}

export async function getManagedResults(req: Request, res: Response) {
  const examId = req.query.examinationId ? Number(req.query.examinationId) : undefined;
  return sendSuccess(res, await listFacultyResults(req.auth!.user, examId), 'Managed results retrieved');
}

export async function postEvaluateAnswer(req: Request, res: Response) {
  const { sessionId } = res.locals.validated.params as { sessionId: string };
  const { questionId, marksAwarded, evaluatorComment } = req.body as {
    questionId: number;
    marksAwarded: number;
    evaluatorComment?: string;
  };
  const updated = await evaluateDescriptiveAnswer(
    sessionId,
    questionId,
    marksAwarded,
    evaluatorComment,
    req.auth!.user,
    req.ip ?? null
  );
  return sendSuccess(res, updated, 'Answer evaluated');
}

export async function postPublishResults(req: Request, res: Response) {
  const { examinationId, publish } = req.body as { examinationId: number; publish: boolean };
  return sendSuccess(
    res,
    await publishExamResults(examinationId, publish, req.auth!.user, req.ip ?? null),
    publish ? 'Results published' : 'Results unpublished'
  );
}

export async function getStudentDashboard(req: Request, res: Response) {
  const studentId = req.auth!.user.id;
  const [coursesCount, upcomingExams, completedCount, resultsCount, unreadNotifications, history] =
    await prisma.$transaction([
      prisma.courseEnrollment.count({ where: { studentId } }),
      prisma.examination.count({
        where: {
          status: { in: ['SCHEDULED', 'ACTIVE'] },
          students: { some: { studentId, isEligible: true } },
        },
      }),
      prisma.examinationSession.count({
        where: { studentId, status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'EXPIRED'] } },
      }),
      prisma.examinationResult.count({ where: { studentId, publishedAt: { not: null } } }),
      prisma.notification.count({ where: { userId: studentId, isRead: false } }),
      prisma.examinationSession.findMany({
        where: { studentId },
        orderBy: { startedAt: 'desc' },
        take: 10,
        select: {
          id: true,
          attemptNumber: true,
          status: true,
          startedAt: true,
          submittedAt: true,
          receiptCode: true,
          examination: { select: { id: true, title: true, course: { select: { code: true } } } },
        },
      }),
    ]);

  return sendSuccess(
    res,
    { coursesCount, upcomingExams, completedCount, resultsCount, unreadNotifications, history },
    'Student dashboard retrieved'
  );
}

export async function getStudentNotifications(req: Request, res: Response) {
  const items = await prisma.notification.findMany({
    where: { userId: req.auth!.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return sendSuccess(res, items, 'Notifications retrieved');
}

export async function getFacultyDashboard(req: Request, res: Response) {
  const facultyId = req.auth!.user.id;
  const isAdmin = req.auth!.user.roles.includes('ADMIN');
  const courseFilter = isAdmin ? {} : { facultyAssignments: { some: { facultyId } } };

  const [coursesCount, examsCount, activeSessions, flaggedSessions, pendingEvaluations] =
    await prisma.$transaction([
      prisma.course.count({ where: courseFilter }),
      prisma.examination.count({ where: { course: courseFilter } }),
      prisma.examinationSession.count({ where: { status: 'IN_PROGRESS', examination: { course: courseFilter } } }),
      prisma.examinationSession.count({ where: { isFlagged: true, examination: { course: courseFilter } } }),
      prisma.examinationResult.count({ where: { gradeStatus: 'PENDING_EVALUATION', examination: { course: courseFilter } } }),
    ]);

  return sendSuccess(
    res,
    { coursesCount, examsCount, activeSessions, flaggedSessions, pendingEvaluations },
    'Faculty dashboard retrieved'
  );
}
