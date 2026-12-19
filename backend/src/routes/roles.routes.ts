import { Router } from 'express';
import { getRoles, putRolePermissions } from '../controllers/userAdmin.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import { idParamSchema, updateRolePermissionsSchema } from '../validators/admin.validators.js';

export const rolesRouter = Router();

rolesRouter.use(requireAuth, requireMfaCompleted);

rolesRouter.get('/', requirePermission('role:manage'), getRoles);
rolesRouter.put(
  '/:id/permissions',
  requireCsrf,
  requirePermission('role:manage'),
  validateRequest({ params: idParamSchema, body: updateRolePermissionsSchema }),
  putRolePermissions
);
