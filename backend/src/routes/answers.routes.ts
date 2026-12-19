import { Router } from 'express';
import { postEvaluateAnswer } from '../controllers/session.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import { evaluateAnswerSchema, sessionIdParamSchema } from '../validators/session.validators.js';

export const answersRouter = Router();

answersRouter.use(requireAuth, requireMfaCompleted);
answersRouter.post(
  '/:sessionId/evaluate',
  requireCsrf,
  requirePermission('exam:evaluate'),
  validateRequest({ params: sessionIdParamSchema, body: evaluateAnswerSchema }),
  postEvaluateAnswer
);
