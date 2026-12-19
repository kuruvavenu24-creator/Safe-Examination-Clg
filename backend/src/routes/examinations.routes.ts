import { Router } from 'express';
import {
  getExaminationById,
  getExaminations,
  patchExamination,
  postAssignExamStudents,
  postExamination,
  putExaminationPaper,
} from '../controllers/exam.controller.js';
import { requireAuth, requireCsrf, requireMfaCompleted } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validate.js';
import { idParamSchema } from '../validators/admin.validators.js';
import {
  assignExamStudentsSchema,
  attachQuestionsSchema,
  createExaminationSchema,
  updateExaminationSchema,
} from '../validators/exam.validators.js';

export const examinationsRouter = Router();

examinationsRouter.use(requireAuth, requireMfaCompleted);

examinationsRouter.get('/', getExaminations);
examinationsRouter.get('/:id', validateRequest({ params: idParamSchema }), getExaminationById);
examinationsRouter.post(
  '/',
  requireCsrf,
  requirePermission('exam:create'),
  validateRequest({ body: createExaminationSchema }),
  postExamination
);
examinationsRouter.patch(
  '/:id',
  requireCsrf,
  requirePermission('exam:create'),
  validateRequest({ params: idParamSchema, body: updateExaminationSchema }),
  patchExamination
);
examinationsRouter.put(
  '/:id/paper',
  requireCsrf,
  requirePermission('exam:create'),
  validateRequest({ params: idParamSchema, body: attachQuestionsSchema }),
  putExaminationPaper
);
examinationsRouter.post(
  '/:id/students',
  requireCsrf,
  requirePermission('exam:create'),
  validateRequest({ params: idParamSchema, body: assignExamStudentsSchema }),
  postAssignExamStudents
);
