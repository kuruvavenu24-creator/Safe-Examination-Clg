import { Router } from 'express';
import { archiveQuestion, getQuestions, postQuestion } from '../controllers/question.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import { idParamSchema } from '../validators/admin.validators.js';
import { createQuestionSchema } from '../validators/exam.validators.js';

export const questionsRouter = Router();

questionsRouter.use(requireAuth, requireMfaCompleted, requirePermission('question:manage'));
questionsRouter.get('/', getQuestions);
questionsRouter.post('/', requireCsrf, validateRequest({ body: createQuestionSchema }), postQuestion);
questionsRouter.delete(
  '/:id',
  requireCsrf,
  validateRequest({ params: idParamSchema }),
  archiveQuestion
);
