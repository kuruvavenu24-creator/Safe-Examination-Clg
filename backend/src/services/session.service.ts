import { prisma } from '../config/prisma.js';
import {
  generateCsrfToken,
  generateOpaqueToken,
  hashOpaqueToken,
} from '../security/password.js';

export const SESSION_COOKIE_NAME = 'se_session';

export interface CreateSessionInput {
  userId: number;
  ipAddress?: string | null;
  userAgent?: string | null;
  mfaVerified?: boolean;
  ttlMinutes?: number;
}

export async function createSession(input: CreateSessionInput) {
  const rawToken = generateOpaqueToken(32);
  const csrfToken = generateCsrfToken();
  const ttlMinutes = input.ttlMinutes ?? Number(process.env.SESSION_TTL_MINUTES || 120);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60_000);

  const session = await prisma.userSession.create({
    data: {
      userId: input.userId,
      tokenHash: hashOpaqueToken(rawToken),
      csrfTokenHash: hashOpaqueToken(csrfToken),
      ipAddress: input.ipAddress?.slice(0, 64) ?? null,
      userAgent: input.userAgent?.slice(0, 512) ?? null,
      mfaVerified: input.mfaVerified ?? true,
      expiresAt,
    },
    select: {
      id: true,
      expiresAt: true,
      mfaVerified: true,
    },
  });

  return { session, rawToken, csrfToken };
}

export async function findActiveSessionByToken(rawToken: string) {
  const tokenHash = hashOpaqueToken(rawToken);
  const session = await prisma.userSession.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          departmentId: true,
          status: true,
          mfaEnabled: true,
          userRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: {
                      permission: {
                        select: { code: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now()) {
    return null;
  }

  return session;
}

export async function revokeSession(sessionId: string) {
  return prisma.userSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserSessions(userId: number) {
  return prisma.userSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function markSessionMfaVerified(sessionId: string) {
  return prisma.userSession.update({
    where: { id: sessionId },
    data: { mfaVerified: true, lastActiveAt: new Date() },
  });
}

export async function touchSessionActivity(sessionId: string) {
  return prisma.userSession.update({
    where: { id: sessionId },
    data: { lastActiveAt: new Date() },
  });
}

export async function rotateCsrfToken(sessionId: string): Promise<string> {
  const csrfToken = generateCsrfToken();
  await prisma.userSession.update({
    where: { id: sessionId },
    data: { csrfTokenHash: hashOpaqueToken(csrfToken) },
  });
  return csrfToken;
}
