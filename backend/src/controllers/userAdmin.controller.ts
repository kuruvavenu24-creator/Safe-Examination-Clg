import type { RoleName, UserStatus } from '@prisma/client';
import type { Request, Response } from 'express';
import {
  assignUserRoles,
  createManagedUser,
  listAllPermissions,
  listRolesWithPermissions,
  listUsers,
  updateRolePermissions,
  updateUserStatus,
} from '../services/userAdmin.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getUsers(_req: Request, res: Response) {
  const query = res.locals.validated.query as {
    page?: number;
    limit?: number;
    search?: string;
    status?: UserStatus;
    role?: RoleName;
  };
  const result = await listUsers(query);
  return sendSuccess(res, result.items, 'Users retrieved', 200, result.meta);
}

export async function createUser(req: Request, res: Response) {
  const body = req.body as {
    fullName: string;
    email: string;
    password: string;
    departmentId?: number | null;
    roles: RoleName[];
  };
  const created = await createManagedUser(body, req.auth!.user.id, req.ip ?? null);
  return sendSuccess(res, created, 'User created', 201);
}

export async function patchUserStatus(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  const { status } = req.body as { status: UserStatus };
  const updated = await updateUserStatus(id, status, req.auth!.user.id, req.ip ?? null);
  return sendSuccess(res, updated, 'User status updated');
}

export async function putUserRoles(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  const { roles } = req.body as { roles: RoleName[] };
  const updated = await assignUserRoles(id, roles, req.auth!.user.id, req.ip ?? null);
  return sendSuccess(res, updated, 'User roles updated');
}

export async function getRoles(_req: Request, res: Response) {
  const roles = await listRolesWithPermissions();
  return sendSuccess(res, roles, 'Roles retrieved');
}

export async function putRolePermissions(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  const { permissionCodes } = req.body as { permissionCodes: string[] };
  const updated = await updateRolePermissions(
    id,
    permissionCodes,
    req.auth!.user.id,
    req.ip ?? null
  );
  return sendSuccess(res, updated, 'Role permissions updated');
}

export async function getPermissions(_req: Request, res: Response) {
  const permissions = await listAllPermissions();
  return sendSuccess(res, permissions, 'Permissions retrieved');
}
