import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { adminRouter } from './routes/admin.routes.js';
import { answersRouter } from './routes/answers.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { coursesRouter } from './routes/courses.routes.js';
import { departmentsRouter } from './routes/departments.routes.js';
import { examinationsRouter } from './routes/examinations.routes.js';
import { facultyRouter } from './routes/faculty.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { permissionsRouter } from './routes/permissions.routes.js';
import { questionsRouter } from './routes/questions.routes.js';
import { resultsRouter } from './routes/results.routes.js';
import { rolesRouter } from './routes/roles.routes.js';
import { sessionsRouter } from './routes/sessions.routes.js';
import { studentsRouter } from './routes/students.routes.js';
import { usersRouter } from './routes/users.routes.js';

export interface AppOptions {
  corsOrigin?: string;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  const allowedOrigin = options.corsOrigin ?? process.env.CORS_ORIGIN ?? 'http://localhost:5173';

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
    })
  );
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again shortly.',
        },
      },
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/roles', rolesRouter);
  app.use('/api/permissions', permissionsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/departments', departmentsRouter);
  app.use('/api/courses', coursesRouter);
  app.use('/api/questions', questionsRouter);
  app.use('/api/examinations', examinationsRouter);
  app.use('/api/sessions', sessionsRouter);
  app.use('/api/answers', answersRouter);
  app.use('/api/results', resultsRouter);
  app.use('/api/students', studentsRouter);
  app.use('/api/faculty', facultyRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
