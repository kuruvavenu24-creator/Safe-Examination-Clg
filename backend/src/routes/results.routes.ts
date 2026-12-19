import { Router } from 'express';
import {
  getManagedResults,
  getMyResults,
  postPublishResults,
} from '../controllers/session.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import { publishResultsSchema } from '../validators/session.validators.js';

export const resultsRouter = Router();

resultsRouter.use(requireAuth, requireMfaCompleted);
resultsRouter.get('/me', requirePermission('result:read:own'), getMyResults);
resultsRouter.get('/', requirePermission('exam:evaluate'), getManagedResults);
resultsRouter.post(
  '/publish',
  requireCsrf,
  requirePermission('exam:evaluate'),
  validateRequest({ body: publishResultsSchema }),
  postPublishResults
);
