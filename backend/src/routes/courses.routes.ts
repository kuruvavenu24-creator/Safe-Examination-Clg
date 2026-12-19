import { Router } from 'express';
import {
  getCourses,
  getCourseStudents,
  postAssignFaculty,
  postCourse,
  postEnrollStudents,
} from '../controllers/academic.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import {
  assignFacultySchema,
  createCourseSchema,
  enrollStudentsSchema,
} from '../validators/academic.validators.js';
import { idParamSchema } from '../validators/admin.validators.js';

export const coursesRouter = Router();

coursesRouter.use(requireAuth, requireMfaCompleted);
coursesRouter.get('/', requirePermission('course:read:own'), getCourses);
coursesRouter.post(
  '/',
  requireCsrf,
  requirePermission('course:manage'),
  validateRequest({ body: createCourseSchema }),
  postCourse
);
coursesRouter.post(
  '/:id/faculty',
  requireCsrf,
  requirePermission('user:manage'),
  validateRequest({ params: idParamSchema, body: assignFacultySchema }),
  postAssignFaculty
);
coursesRouter.get(
  '/:id/students',
  requirePermission('course:manage'),
  validateRequest({ params: idParamSchema }),
  getCourseStudents
);
coursesRouter.post(
  '/:id/enrollments',
  requireCsrf,
  requirePermission('course:manage'),
  validateRequest({ params: idParamSchema, body: enrollStudentsSchema }),
  postEnrollStudents
);
