import { RoleName, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { hashPassword } from '../security/password.js';
import { ApiError } from '../utils/apiError.js';
import { buildPaginationMeta, normalizePagination } from '../utils/pagination.js';
import { recordAuditEvent } from './audit.service.js';
import { revokeAllUserSessions } from './session.service.js';

export async function listUsers(params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: UserStatus;
  role?: RoleName;
}) {
  const { page, limit, skip } = normalizePagination(params);
  const where = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.role
      ? { userRoles: { some: { role: { name: params.role } } } }
      : {}),
    ...(params.search
      ? {
          OR: [
            { fullName: { contains: params.search } },
            { email: { contains: params.search } },
          ],
        }
      : {}),
  };

  const [total, items] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        status: true,
        mfaEnabled: true,
        departmentId: true,
        lastLoginAt: true,
        createdAt: true,
        department: { select: { id: true, code: true, name: true } },
        userRoles: { select: { role: { select: { id: true, name: true } } } },
      },
    }),
  ]);

  return {
    items: items.map((u) => ({
      ...u,
      roles: u.userRoles.map((ur) => ur.role.name),
      userRoles: undefined,
    })),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function createManagedUser(
  input: {
    fullName: string;
    email: string;
    password: string;
    departmentId?: number | null;
    roles: RoleName[];
  },
  actorId: number,
  ipAddress?: string | null
) {
  const existing = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) {
    throw new ApiError(409, 'EMAIL_EXISTS', 'A user with this email already exists');
  }

  const dbRoles = await prisma.role.findMany({ where: { name: { in: input.roles } } });
  if (dbRoles.length !== input.roles.length) {
    throw new ApiError(400, 'INVALID_ROLE', 'One or more requested roles do not exist');
  }

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      departmentId: input.departmentId ?? null,
      userRoles: {
        create: dbRoles.map((role) => ({ roleId: role.id, assignedBy: actorId })),
      },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      status: true,
      departmentId: true,
      createdAt: true,
    },
  });

  await recordAuditEvent({
    actorId,
    actorRole: 'ADMIN',
    action: 'USER_CREATED',
    resourceType: 'user',
    resourceId: String(user.id),
    status: 'SUCCESS',
    ipAddress,
    details: { roles: input.roles },
  }).catch(() => {});

  return { ...user, roles: input.roles };
}

export async function updateUserStatus(
  userId: number,
  status: UserStatus,
  actorId: number,
  ipAddress?: string | null
) {
  if (userId === actorId && status !== 'ACTIVE') {
    throw new ApiError(400, 'SELF_LOCK_DENIED', 'You cannot lock or disable your own active account');
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      status,
      ...(status === 'ACTIVE' ? { failedLoginCount: 0, lockedUntil: null } : {}),
    },
    select: { id: true, email: true, status: true },
  });

  if (status !== 'ACTIVE') {
    await revokeAllUserSessions(userId);
  }

  await recordAuditEvent({
    actorId,
    actorRole: 'ADMIN',
    action: 'USER_STATUS_UPDATED',
    resourceType: 'user',
    resourceId: String(userId),
    status: 'SUCCESS',
    ipAddress,
    details: { status },
  }).catch(() => {});

  return updated;
}

export async function assignUserRoles(
  userId: number,
  roles: RoleName[],
  actorId: number,
  ipAddress?: string | null
) {
  const dbRoles = await prisma.role.findMany({ where: { name: { in: roles } } });
  if (dbRoles.length !== roles.length) {
    throw new ApiError(400, 'INVALID_ROLE', 'One or more requested roles do not exist');
  }

  await prisma.$transaction([
    prisma.userRole.deleteMany({ where: { userId } }),
    prisma.userRole.createMany({
      data: dbRoles.map((r) => ({ userId, roleId: r.id, assignedBy: actorId })),
    }),
  ]);

  await recordAuditEvent({
    actorId,
    actorRole: 'ADMIN',
    action: 'USER_ROLES_UPDATED',
    resourceType: 'user',
    resourceId: String(userId),
    status: 'SUCCESS',
    ipAddress,
    details: { roles },
  }).catch(() => {});

  return { userId, roles };
}

export async function listRolesWithPermissions() {
  const roles = await prisma.role.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { userRoles: true } },
      rolePermissions: {
        include: {
          permission: { select: { id: true, code: true, module: true, description: true } },
        },
      },
    },
  });

  return roles.map((role) => ({
    id: role.id,
    name: role.name,
    description: role.description,
    userCount: role._count.userRoles,
    permissions: role.rolePermissions.map((rp) => rp.permission),
  }));
}

export async function updateRolePermissions(
  roleId: number,
  permissionCodes: string[],
  actorId: number,
  ipAddress?: string | null
) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) {
    throw new ApiError(404, 'ROLE_NOT_FOUND', 'Role not found');
  }

  const permissions = await prisma.permission.findMany({
    where: { code: { in: permissionCodes } },
  });
  if (permissions.length !== permissionCodes.length) {
    throw new ApiError(400, 'INVALID_PERMISSION', 'One or more permission codes are unknown');
  }

  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    prisma.rolePermission.createMany({
      data: permissions.map((p) => ({ roleId, permissionId: p.id })),
    }),
  ]);

  await recordAuditEvent({
    actorId,
    actorRole: 'ADMIN',
    action: 'ROLE_PERMISSIONS_UPDATED',
    resourceType: 'role',
    resourceId: String(roleId),
    status: 'SUCCESS',
    ipAddress,
    details: { roleName: role.name, permissionCodes },
  }).catch(() => {});

  return { roleId, roleName: role.name, permissions };
}

export async function listAllPermissions() {
  return prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { code: 'asc' }] });
}
