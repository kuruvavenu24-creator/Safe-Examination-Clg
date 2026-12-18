import { Router } from 'express';
import { getDatabaseHealth, getHealth } from '../controllers/health.controller.js';

export const healthRouter = Router();

healthRouter.get('/', getHealth);
healthRouter.get('/db', (req, res, next) => {
  void getDatabaseHealth(req, res).catch(next);
});
