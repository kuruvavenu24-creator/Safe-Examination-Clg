import { RoleName, UserStatus } from '@prisma/client';
import { z } from 'zod';

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(120).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  role: z.nativeEnum(RoleName).optional(),
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(191).toLowerCase(),
  password: z.string().min(10).max(128),
  departmentId: z.number().int().positive().nullable().optional(),
  roles: z.array(z.nativeEnum(RoleName)).min(1),
});

export const updateUserStatusSchema = z.object({
  status: z.nativeEnum(UserStatus),
});

export const assignRolesSchema = z.object({
  roles: z.array(z.nativeEnum(RoleName)).min(1),
});

export const updateRolePermissionsSchema = z.object({
  permissionCodes: z.array(z.string().trim().min(1).max(80)),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const departmentSchema = z.object({
  code: z.string().trim().min(2).max(32).toUpperCase(),
  name: z.string().trim().min(2).max(120),
  headUserId: z.number().int().positive().nullable().optional(),
});

export const platformConfigUpdateSchema = z.object({
  configKey: z.string().trim().min(2).max(100),
  configValue: z.string().max(4000),
  description: z.string().max(255).optional(),
});
