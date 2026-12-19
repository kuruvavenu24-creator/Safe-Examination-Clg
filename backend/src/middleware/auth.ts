import type { NextFunction, Request, Response } from 'express';
import { hashOpaqueToken } from '../security/password.js';
import { safeEqualHex } from '../security/crypto.js';
import {
  SESSION_COOKIE_NAME,
  findActiveSessionByToken,
  touchSessionActivity,
} from '../services/session.service.js';
import { ApiError } from '../utils/apiError.js';
import '../types/auth.js';

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (!rawToken) {
      return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'));
    }

    const session = await findActiveSessionByToken(rawToken);
    if (!session) {
      return next(new ApiError(401, 'SESSION_INVALID', 'Session expired or revoked'));
    }

    if (session.user.status !== 'ACTIVE') {
      return next(new ApiError(403, 'ACCOUNT_INACTIVE', 'Account is locked or disabled'));
    }

    const roles = session.user.userRoles.map((ur) => ur.role.name);
    const permissionSet = new Set<string>();
    for (const ur of session.user.userRoles) {
      for (const rp of ur.role.rolePermissions) {
        permissionSet.add(rp.permission.code);
      }
    }

    req.auth = {
      sessionId: session.id,
      csrfTokenHash: session.csrfTokenHash,
      mfaVerified: session.mfaVerified,
      user: {
        id: session.user.id,
        fullName: session.user.fullName,
        email: session.user.email,
        departmentId: session.user.departmentId,
        roles,
        permissions: Array.from(permissionSet),
        mfaEnabled: session.user.mfaEnabled,
      },
    };

    // Keep sliding activity timestamp updated asynchronously without blocking the request.
    if (Date.now() - session.lastActiveAt.getTime() > 60_000) {
      void touchSessionActivity(session.id).catch(() => {});
    }

    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireMfaCompleted(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) {
    return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'));
  }
  if (req.auth.user.mfaEnabled && !req.auth.mfaVerified) {
    return next(new ApiError(403, 'MFA_REQUIRED', 'Multi-factor authentication verification required'));
  }
  return next();
}

export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    return next();
  }
  if (!req.auth) {
    return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'));
  }
  const csrfHeader = req.header('X-CSRF-Token');
  if (!csrfHeader) {
    return next(new ApiError(403, 'CSRF_INVALID', 'Missing CSRF token'));
  }
  const candidateHash = hashOpaqueToken(csrfHeader);
  if (!safeEqualHex(candidateHash, req.auth.csrfTokenHash)) {
    return next(new ApiError(403, 'CSRF_INVALID', 'Invalid CSRF token'));
  }
  return next();
}
