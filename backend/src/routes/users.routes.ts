import { Router } from 'express';
import {
  createUser,
  getUsers,
  patchUserStatus,
  putUserRoles,
} from '../controllers/userAdmin.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import {
  assignRolesSchema,
  createUserSchema,
  idParamSchema,
  listUsersQuerySchema,
  updateUserStatusSchema,
} from '../validators/admin.validators.js';

export const usersRouter = Router();

usersRouter.use(requireAuth, requireMfaCompleted);

usersRouter.get(
  '/',
  requirePermission('user:read'),
  validateRequest({ query: listUsersQuerySchema }),
  getUsers
);
usersRouter.post(
  '/',
  requireCsrf,
  requirePermission('user:manage'),
  validateRequest({ body: createUserSchema }),
  createUser
);
usersRouter.patch(
  '/:id/status',
  requireCsrf,
  requirePermission('user:manage'),
  validateRequest({ params: idParamSchema, body: updateUserStatusSchema }),
  patchUserStatus
);
usersRouter.put(
  '/:id/roles',
  requireCsrf,
  requirePermission('role:manage'),
  validateRequest({ params: idParamSchema, body: assignRolesSchema }),
  putUserRoles
);
