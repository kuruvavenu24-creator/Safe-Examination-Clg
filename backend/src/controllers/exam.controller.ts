import type { Request, Response } from 'express';
import {
  assignStudentsToExam,
  attachQuestionsToExam,
  createExamination,
  getExaminationDetailForUser,
  listExaminationsForUser,
  updateExamination,
} from '../services/exam.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getExaminations(req: Request, res: Response) {
  return sendSuccess(res, await listExaminationsForUser(req.auth!.user), 'Examinations retrieved');
}

export async function getExaminationById(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  return sendSuccess(
    res,
    await getExaminationDetailForUser(id, req.auth!.user),
    'Examination retrieved'
  );
}

export async function postExamination(req: Request, res: Response) {
  const exam = await createExamination(req.body, req.auth!.user, req.ip ?? null);
  return sendSuccess(res, exam, 'Examination created', 201);
}

export async function patchExamination(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  const exam = await updateExamination(id, req.body, req.auth!.user, req.ip ?? null);
  return sendSuccess(res, exam, 'Examination updated');
}

export async function putExaminationPaper(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  const { items } = req.body as {
    items: Array<{ questionId: number; questionOrder: number; marksOverride?: number | null }>;
  };
  return sendSuccess(
    res,
    await attachQuestionsToExam(id, items, req.auth!.user, req.ip ?? null),
    'Question paper updated'
  );
}

export async function postAssignExamStudents(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  const { studentIds } = req.body as { studentIds: number[] };
  return sendSuccess(
    res,
    await assignStudentsToExam(id, studentIds, req.auth!.user, req.ip ?? null),
    'Eligible students assigned'
  );
}
