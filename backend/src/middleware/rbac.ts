import type { RoleName } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/apiError.js';
import '../types/auth.js';

export function requireRole(...allowedRoles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'));
    }
    const hasAllowed = req.auth.user.roles.some((role) => allowedRoles.includes(role));
    if (!hasAllowed) {
      return next(new ApiError(403, 'FORBIDDEN', 'Insufficient role privileges'));
    }
    return next();
  };
}

export function requirePermission(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'));
    }
    const userPerms = new Set(req.auth.user.permissions);
    const hasAll = requiredPermissions.every((perm) => userPerms.has(perm));
    if (!hasAll) {
      return next(new ApiError(403, 'FORBIDDEN', 'Insufficient permissions for this action'));
    }
    return next();
  };
}

export function requireAnyPermission(...permissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'));
    }
    const userPerms = new Set(req.auth.user.permissions);
    const hasOne = permissions.some((perm) => userPerms.has(perm));
    if (!hasOne) {
      return next(new ApiError(403, 'FORBIDDEN', 'Insufficient permissions for this action'));
    }
    return next();
  };
}
