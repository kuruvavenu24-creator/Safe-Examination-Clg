import { z } from 'zod';

export const createDepartmentSchema = z.object({
  code: z.string().trim().min(2).max(32).toUpperCase(),
  name: z.string().trim().min(2).max(120),
  headUserId: z.number().int().positive().nullable().optional(),
});

export const createCourseSchema = z.object({
  code: z.string().trim().min(2).max(32).toUpperCase(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional(),
  departmentId: z.number().int().positive(),
  semester: z.string().trim().min(1).max(32),
});

export const updateCourseSchema = createCourseSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const assignFacultySchema = z.object({
  facultyId: z.number().int().positive(),
});

export const enrollStudentsSchema = z.object({
  studentIds: z.array(z.number().int().positive()).min(1).max(500),
});
