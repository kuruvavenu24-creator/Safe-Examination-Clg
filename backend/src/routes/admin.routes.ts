import { Router } from 'express';
import {
  getPlatformConfigs,
  getPlatformHealth,
  putPlatformConfig,
} from '../controllers/academic.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import { platformConfigUpdateSchema } from '../validators/admin.validators.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireMfaCompleted);
adminRouter.get('/settings', requirePermission('platform:configure'), getPlatformConfigs);
adminRouter.put(
  '/settings',
  requireCsrf,
  requirePermission('platform:configure'),
  validateRequest({ body: platformConfigUpdateSchema }),
  putPlatformConfig
);
adminRouter.get('/health', requirePermission('platform:health'), getPlatformHealth);
