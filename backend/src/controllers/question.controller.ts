import type { QuestionDifficulty, QuestionType } from '@prisma/client';
import type { Request, Response } from 'express';
import { createQuestion, deleteQuestion, listQuestions } from '../services/question.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getQuestions(req: Request, res: Response) {
  const q = req.query as {
    courseId?: string;
    type?: QuestionType;
    difficulty?: QuestionDifficulty;
    search?: string;
  };
  const items = await listQuestions(req.auth!.user, {
    courseId: q.courseId ? Number(q.courseId) : undefined,
    type: q.type,
    difficulty: q.difficulty,
    search: q.search,
  });
  return sendSuccess(res, items, 'Questions retrieved');
}

export async function postQuestion(req: Request, res: Response) {
  const created = await createQuestion(req.body, req.auth!.user, req.ip ?? null);
  return sendSuccess(res, created, 'Question created', 201);
}

export async function archiveQuestion(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  await deleteQuestion(id, req.auth!.user, req.ip ?? null);
  return sendSuccess(res, null, 'Question archived');
}
