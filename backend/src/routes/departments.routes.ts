import { Router } from 'express';
import { getDepartments, postDepartment } from '../controllers/academic.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import { createDepartmentSchema } from '../validators/academic.validators.js';

export const departmentsRouter = Router();

departmentsRouter.use(requireAuth, requireMfaCompleted);
departmentsRouter.get('/', getDepartments);
departmentsRouter.post(
  '/',
  requireCsrf,
  requirePermission('department:manage'),
  validateRequest({ body: createDepartmentSchema }),
  postDepartment
);
