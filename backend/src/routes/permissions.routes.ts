import { Router } from 'express';
import { getPermissions } from '../controllers/userAdmin.controller.js';
import { requireAuth, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';

export const permissionsRouter = Router();

permissionsRouter.use(requireAuth, requireMfaCompleted);
permissionsRouter.get('/', requirePermission('role:manage'), getPermissions);
