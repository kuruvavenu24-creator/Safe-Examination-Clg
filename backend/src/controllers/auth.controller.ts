import type { Request, Response } from 'express';
import {
  changeOwnPassword,
  initiateMfaSetup,
  loginUser,
  logoutSession,
  registerStudent,
  requestPasswordReset,
  resetPasswordWithToken,
  verifyAndActivateMfa,
} from '../services/auth.service.js';
import { SESSION_COOKIE_NAME, rotateCsrfToken } from '../services/session.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

function cookieOptions(expiresAt?: Date) {
  const isSecure = process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isSecure,
    path: '/',
    ...(expiresAt ? { expires: expiresAt } : {}),
  };
}

function getRequestMeta(req: Request) {
  return {
    ipAddress: req.ip ?? req.socket.remoteAddress ?? null,
    userAgent: req.get('user-agent') ?? null,
  };
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body as { email: string; password: string };
  const result = await loginUser(email, password, getRequestMeta(req));

  res.cookie(SESSION_COOKIE_NAME, result.rawToken, cookieOptions(result.expiresAt));
  return sendSuccess(
    res,
    {
      user: result.user,
      csrfToken: result.csrfToken,
      mfaRequired: result.mfaRequired,
      expiresAt: result.expiresAt,
    },
    result.mfaRequired ? 'MFA verification required' : 'Signed in successfully'
  );
}

export async function register(req: Request, res: Response) {
  const { fullName, email, password } = req.body as {
    fullName: string;
    email: string;
    password: string;
  };
  const user = await registerStudent(fullName, email, password, getRequestMeta(req));
  return sendSuccess(res, { user }, 'Account created successfully', 201);
}

export async function me(req: Request, res: Response) {
  const csrfToken = await rotateCsrfToken(req.auth!.sessionId);
  return sendSuccess(
    res,
    {
      user: req.auth!.user,
      mfaRequired: req.auth!.user.mfaEnabled && !req.auth!.mfaVerified,
      csrfToken,
    },
    'Session active'
  );
}

export async function getCsrf(req: Request, res: Response) {
  const csrfToken = await rotateCsrfToken(req.auth!.sessionId);
  return sendSuccess(res, { csrfToken }, 'CSRF token issued');
}

export async function logout(req: Request, res: Response) {
  if (req.auth) {
    await logoutSession(
      req.auth.sessionId,
      req.auth.user.id,
      req.auth.user.roles[0] ?? null,
      req.ip ?? null
    );
  }
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
  return sendSuccess(res, null, 'Signed out successfully');
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = req.body as { email: string };
  const result = await requestPasswordReset(email, getRequestMeta(req));
  return sendSuccess(res, result, result.message);
}

export async function resetPassword(req: Request, res: Response) {
  const { token, newPassword } = req.body as { token: string; newPassword: string };
  await resetPasswordWithToken(token, newPassword, getRequestMeta(req));
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
  return sendSuccess(res, null, 'Password updated. Please sign in with your new password.');
}

export async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = req.body as {
    currentPassword: string;
    newPassword: string;
  };
  await changeOwnPassword(req.auth!.user.id, currentPassword, newPassword, getRequestMeta(req));
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
  return sendSuccess(res, null, 'Password changed. Please sign in again.');
}

export async function setupMfa(req: Request, res: Response) {
  const result = await initiateMfaSetup(req.auth!.user.id);
  return sendSuccess(res, result, 'MFA setup initialized');
}

export async function verifyMfa(req: Request, res: Response) {
  const { code } = req.body as { code: string };
  await verifyAndActivateMfa(req.auth!.user.id, req.auth!.sessionId, code, getRequestMeta(req));
  return sendSuccess(res, { mfaVerified: true }, 'MFA verified successfully');
}
