import { RoleName } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { decryptSensitive, encryptSensitive } from '../security/crypto.js';
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  verifyPassword,
} from '../security/password.js';
import { generateTotpSecret, verifyTotpCode } from '../security/totp.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEvent } from './audit.service.js';
import {
  createSession,
  markSessionMfaVerified,
  revokeAllUserSessions,
  revokeSession,
} from './session.service.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const RESET_TOKEN_MINUTES = 30;

function getEncryptionKey(): string {
  const key = process.env.ENCRYPTION_KEY;
  if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
    throw new ApiError(500, 'CRYPTO_CONFIG_ERROR', 'Encryption key is not configured');
  }
  return key;
}

function serializeUserRoles(
  userRoles: Array<{
    role: {
      name: RoleName;
      rolePermissions: Array<{ permission: { code: string } }>;
    };
  }>
) {
  const roles = userRoles.map((ur) => ur.role.name);
  const perms = new Set<string>();
  for (const ur of userRoles) {
    for (const rp of ur.role.rolePermissions) {
      perms.add(rp.permission.code);
    }
  }
  return { roles, permissions: Array.from(perms) };
}

export interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function loginUser(email: string, password: string, meta: RequestMeta) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      userRoles: {
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: { select: { code: true } } },
              },
            },
          },
        },
      },
    },
  });

  if (!user) {
    await prisma.loginAttempt.create({
      data: {
        emailEntered: email,
        ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        userAgent: meta.userAgent?.slice(0, 512) ?? null,
        success: false,
        failureReason: 'USER_NOT_FOUND',
      },
    });
    await recordAuditEvent({
      action: 'AUTH_LOGIN',
      resourceType: 'auth',
      status: 'FAILURE',
      ipAddress: meta.ipAddress,
      details: { email, reason: 'INVALID_CREDENTIALS' },
    }).catch(() => {});
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (user.status === 'DISABLED') {
    await prisma.loginAttempt.create({
      data: {
        emailEntered: email,
        userId: user.id,
        ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        userAgent: meta.userAgent?.slice(0, 512) ?? null,
        success: false,
        failureReason: 'ACCOUNT_DISABLED',
      },
    });
    throw new ApiError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled');
  }

  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    await prisma.loginAttempt.create({
      data: {
        emailEntered: email,
        userId: user.id,
        ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        userAgent: meta.userAgent?.slice(0, 512) ?? null,
        success: false,
        failureReason: 'ACCOUNT_LOCKED',
      },
    });
    throw new ApiError(
      423,
      'ACCOUNT_LOCKED',
      'Account temporarily locked due to repeated failed attempts. Try again later.'
    );
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    const nextCount = user.failedLoginCount + 1;
    const shouldLock = nextCount >= MAX_FAILED_ATTEMPTS;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: shouldLock ? 0 : nextCount,
        lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000) : null,
        status: shouldLock ? 'LOCKED' : user.status,
      },
    });

    await prisma.loginAttempt.create({
      data: {
        emailEntered: email,
        userId: user.id,
        ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        userAgent: meta.userAgent?.slice(0, 512) ?? null,
        success: false,
        failureReason: shouldLock ? 'LOCKED_AFTER_THRESHOLD' : 'INVALID_PASSWORD',
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.userRoles[0]?.role.name ?? null,
      action: shouldLock ? 'AUTH_ACCOUNT_LOCKED' : 'AUTH_LOGIN',
      resourceType: 'user',
      resourceId: String(user.id),
      status: 'FAILURE',
      ipAddress: meta.ipAddress,
      details: { reason: shouldLock ? 'MAX_FAILED_ATTEMPTS' : 'INVALID_PASSWORD' },
    }).catch(() => {});

    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginCount: 0,
      lockedUntil: null,
      status: 'ACTIVE',
      lastLoginAt: new Date(),
    },
  });

  await prisma.loginAttempt.create({
    data: {
      emailEntered: email,
      userId: user.id,
      ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
      userAgent: meta.userAgent?.slice(0, 512) ?? null,
      success: true,
    },
  });

  const mfaRequired = user.mfaEnabled && Boolean(user.mfaSecretEncrypted);
  const { session, rawToken, csrfToken } = await createSession({
    userId: user.id,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    mfaVerified: !mfaRequired,
  });

  const { roles, permissions } = serializeUserRoles(user.userRoles);

  await recordAuditEvent({
    actorId: user.id,
    actorRole: roles[0] ?? null,
    action: 'AUTH_LOGIN',
    resourceType: 'session',
    resourceId: session.id,
    status: 'SUCCESS',
    ipAddress: meta.ipAddress,
    details: { mfaRequired },
  }).catch(() => {});

  return {
    rawToken,
    csrfToken,
    expiresAt: session.expiresAt,
    mfaRequired,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      departmentId: user.departmentId,
      roles,
      permissions,
      mfaEnabled: user.mfaEnabled,
    },
  };
}

export async function registerStudent(
  fullName: string,
  email: string,
  password: string,
  meta: RequestMeta
) {
  const selfRegSetting = await prisma.platformConfig.findUnique({
    where: { configKey: 'allow_self_registration' },
  });
  if (selfRegSetting && selfRegSetting.configValue === 'false') {
    throw new ApiError(403, 'REGISTRATION_DISABLED', 'Self-registration is currently disabled');
  }

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    throw new ApiError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
  }

  const studentRole = await prisma.role.findUnique({ where: { name: RoleName.STUDENT } });
  if (!studentRole) {
    throw new ApiError(500, 'ROLE_NOT_INITIALIZED', 'Student role is not configured');
  }

  const passwordHash = await hashPassword(password);
  // Self-registration strictly assigns STUDENT role regardless of any client input.
  const created = await prisma.user.create({
    data: {
      fullName,
      email,
      passwordHash,
      userRoles: {
        create: {
          roleId: studentRole.id,
        },
      },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      createdAt: true,
    },
  });

  await recordAuditEvent({
    actorId: created.id,
    actorRole: 'STUDENT',
    action: 'AUTH_REGISTER',
    resourceType: 'user',
    resourceId: String(created.id),
    status: 'SUCCESS',
    ipAddress: meta.ipAddress,
  }).catch(() => {});

  return created;
}

export async function logoutSession(sessionId: string, actorId: number, actorRole?: string | null, ip?: string | null) {
  await revokeSession(sessionId);
  await recordAuditEvent({
    actorId,
    actorRole: actorRole ?? null,
    action: 'AUTH_LOGOUT',
    resourceType: 'session',
    resourceId: sessionId,
    status: 'SUCCESS',
    ipAddress: ip,
  }).catch(() => {});
}

export async function requestPasswordReset(email: string, meta: RequestMeta) {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, status: true } });
  let devResetToken: string | undefined;

  if (user && user.status !== 'DISABLED') {
    const rawToken = generateOpaqueToken(32);
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashOpaqueToken(rawToken),
        expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000),
      },
    });
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
      devResetToken = rawToken;
    }
    await recordAuditEvent({
      actorId: user.id,
      action: 'AUTH_PASSWORD_RESET_REQUESTED',
      resourceType: 'user',
      resourceId: String(user.id),
      status: 'SUCCESS',
      ipAddress: meta.ipAddress,
    }).catch(() => {});
  }

  // Uniform message avoids disclosing whether an email exists.
  return {
    message: 'If an eligible account exists for this email, password reset instructions have been issued.',
    ...(devResetToken ? { devResetToken } : {}),
  };
}

export async function resetPasswordWithToken(token: string, newPassword: string, meta: RequestMeta) {
  const tokenHash = hashOpaqueToken(token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(400, 'INVALID_RESET_TOKEN', 'Reset token is invalid or expired');
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: {
        passwordHash,
        failedLoginCount: 0,
        lockedUntil: null,
        status: 'ACTIVE',
      },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);
  await revokeAllUserSessions(record.userId);

  await recordAuditEvent({
    actorId: record.userId,
    action: 'AUTH_PASSWORD_RESET_COMPLETED',
    resourceType: 'user',
    resourceId: String(record.userId),
    status: 'SUCCESS',
    ipAddress: meta.ipAddress,
  }).catch(() => {});
}

export async function changeOwnPassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
  meta: RequestMeta
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });
  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
  }
  const ok = await verifyPassword(currentPassword, user.passwordHash);
  if (!ok) {
    throw new ApiError(400, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect');
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  await revokeAllUserSessions(userId);

  await recordAuditEvent({
    actorId: userId,
    action: 'AUTH_PASSWORD_CHANGED',
    resourceType: 'user',
    resourceId: String(userId),
    status: 'SUCCESS',
    ipAddress: meta.ipAddress,
  }).catch(() => {});
}

export async function initiateMfaSetup(userId: number) {
  const secret = generateTotpSecret();
  const encrypted = encryptSensitive(secret, getEncryptionKey());
  await prisma.user.update({
    where: { id: userId },
    data: { mfaSecretEncrypted: encrypted, mfaEnabled: false },
  });
  return {
    secret,
    otpAuthUri: `otpauth://totp/SafeExam:user-${userId}?secret=${secret}&issuer=SafeExam`,
  };
}

export async function verifyAndActivateMfa(
  userId: number,
  sessionId: string,
  code: string,
  meta: RequestMeta
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, mfaEnabled: true, mfaSecretEncrypted: true },
  });
  if (!user || !user.mfaSecretEncrypted) {
    throw new ApiError(400, 'MFA_NOT_CONFIGURED', 'MFA setup has not been started');
  }
  const secret = decryptSensitive(user.mfaSecretEncrypted, getEncryptionKey());
  if (!verifyTotpCode(secret, code)) {
    await recordAuditEvent({
      actorId: userId,
      action: 'AUTH_MFA_VERIFY',
      resourceType: 'session',
      resourceId: sessionId,
      status: 'FAILURE',
      ipAddress: meta.ipAddress,
    }).catch(() => {});
    throw new ApiError(400, 'MFA_INVALID_CODE', 'Invalid 6-digit verification code');
  }

  if (!user.mfaEnabled) {
    await prisma.user.update({ where: { id: userId }, data: { mfaEnabled: true } });
  }
  await markSessionMfaVerified(sessionId);

  await recordAuditEvent({
    actorId: userId,
    action: 'AUTH_MFA_VERIFY',
    resourceType: 'session',
    resourceId: sessionId,
    status: 'SUCCESS',
    ipAddress: meta.ipAddress,
  }).catch(() => {});
}
