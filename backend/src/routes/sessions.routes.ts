import { Router } from 'express';
import {
  getSessionReceipt,
  getSessionWorkspace,
  postSaveAnswer,
  postStartSession,
  postSubmitSession,
} from '../controllers/session.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import {
  saveAnswerSchema,
  sessionIdParamSchema,
  startSessionSchema,
} from '../validators/session.validators.js';

export const sessionsRouter = Router();

sessionsRouter.use(requireAuth, requireMfaCompleted, requirePermission('exam:take'));
sessionsRouter.post('/', requireCsrf, validateRequest({ body: startSessionSchema }), postStartSession);
sessionsRouter.get('/:sessionId', validateRequest({ params: sessionIdParamSchema }), getSessionWorkspace);
sessionsRouter.put(
  '/:sessionId/answers',
  requireCsrf,
  validateRequest({ params: sessionIdParamSchema, body: saveAnswerSchema }),
  postSaveAnswer
);
sessionsRouter.post(
  '/:sessionId/submit',
  requireCsrf,
  validateRequest({ params: sessionIdParamSchema }),
  postSubmitSession
);
sessionsRouter.get(
  '/:sessionId/receipt',
  validateRequest({ params: sessionIdParamSchema }),
  getSessionReceipt
);
