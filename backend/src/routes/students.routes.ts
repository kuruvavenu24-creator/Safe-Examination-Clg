import { Router } from 'express';
import { getStudentDashboard, getStudentNotifications } from '../controllers/session.controller.js';
import { requireAuth, requireMfaCompleted } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

export const studentsRouter = Router();

studentsRouter.use(requireAuth, requireMfaCompleted, requireRole('STUDENT'));
studentsRouter.get('/dashboard', getStudentDashboard);
studentsRouter.get('/notifications', getStudentNotifications);
