import { Router } from 'express';
import { getFacultyDashboard } from '../controllers/session.controller.js';
import { requireAuth, requireMfaCompleted } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

export const facultyRouter = Router();

facultyRouter.use(requireAuth, requireMfaCompleted, requireRole('FACULTY', 'ADMIN'));
facultyRouter.get('/dashboard', getFacultyDashboard);
