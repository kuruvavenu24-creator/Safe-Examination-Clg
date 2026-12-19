import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  changePassword,
  forgotPassword,
  getCsrf,
  login,
  logout,
  me,
  register,
  resetPassword,
  setupMfa,
  verifyMfa,
} from '../controllers/auth.controller.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  mfaVerifySchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.validators.js';

export const authRouter = Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again later.',
    },
  },
});

authRouter.post('/login', authRateLimiter, validateRequest({ body: loginSchema }), login);
authRouter.post('/register', authRateLimiter, validateRequest({ body: registerSchema }), register);
authRouter.post(
  '/forgot-password',
  authRateLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPassword
);
authRouter.post(
  '/reset-password',
  authRateLimiter,
  validateRequest({ body: resetPasswordSchema }),
  resetPassword
);

authRouter.get('/me', requireAuth, me);
authRouter.get('/csrf-token', requireAuth, getCsrf);
authRouter.post('/logout', requireAuth, requireCsrf, logout);
authRouter.post(
  '/change-password',
  requireAuth,
  requireCsrf,
  validateRequest({ body: changePasswordSchema }),
  changePassword
);
authRouter.post('/mfa/setup', requireAuth, requireCsrf, setupMfa);
authRouter.post(
  '/mfa/verify',
  requireAuth,
  requireCsrf,
  validateRequest({ body: mfaVerifySchema }),
  verifyMfa
);
