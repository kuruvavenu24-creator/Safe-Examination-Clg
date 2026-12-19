import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import {
  assignFacultyToCourse,
  createCourse,
  createDepartment,
  enrollStudentsInCourse,
  listCourseStudents,
  listCoursesForUser,
  listDepartments,
} from '../services/academic.service.js';
import { recordAuditEvent } from '../services/audit.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getDepartments(_req: Request, res: Response) {
  return sendSuccess(res, await listDepartments(), 'Departments retrieved');
}

export async function postDepartment(req: Request, res: Response) {
  const dept = await createDepartment(req.body, req.auth!.user, req.ip ?? null);
  return sendSuccess(res, dept, 'Department created', 201);
}

export async function getCourses(req: Request, res: Response) {
  return sendSuccess(res, await listCoursesForUser(req.auth!.user), 'Courses retrieved');
}

export async function postCourse(req: Request, res: Response) {
  const course = await createCourse(req.body, req.auth!.user, req.ip ?? null);
  return sendSuccess(res, course, 'Course created', 201);
}

export async function postAssignFaculty(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  const { facultyId } = req.body as { facultyId: number };
  const assignment = await assignFacultyToCourse(id, facultyId, req.auth!.user, req.ip ?? null);
  return sendSuccess(res, assignment, 'Faculty assigned to course', 201);
}

export async function postEnrollStudents(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  const { studentIds } = req.body as { studentIds: number[] };
  const result = await enrollStudentsInCourse(id, studentIds, req.auth!.user, req.ip ?? null);
  return sendSuccess(res, result, 'Students enrolled', 201);
}

export async function getCourseStudents(req: Request, res: Response) {
  const { id } = res.locals.validated.params as { id: number };
  return sendSuccess(res, await listCourseStudents(id, req.auth!.user), 'Course students retrieved');
}

export async function getPlatformConfigs(_req: Request, res: Response) {
  const configs = await prisma.platformConfig.findMany({ orderBy: { configKey: 'asc' } });
  return sendSuccess(res, configs, 'Platform configuration retrieved');
}

export async function putPlatformConfig(req: Request, res: Response) {
  const { configKey, configValue, description } = req.body as {
    configKey: string;
    configValue: string;
    description?: string;
  };
  const saved = await prisma.platformConfig.upsert({
    where: { configKey },
    update: { configValue, ...(description !== undefined ? { description } : {}) },
    create: { configKey, configValue, description },
  });
  await recordAuditEvent({
    actorId: req.auth!.user.id,
    actorRole: req.auth!.user.roles[0],
    action: 'PLATFORM_CONFIG_UPDATED',
    resourceType: 'platform_config',
    resourceId: configKey,
    status: 'SUCCESS',
    ipAddress: req.ip ?? null,
    details: { configKey },
  }).catch(() => {});
  return sendSuccess(res, saved, 'Platform configuration saved');
}

export async function getPlatformHealth(_req: Request, res: Response) {
  const [users, courses, exams, activeSessions, openIncidents, evidenceCount] =
    await prisma.$transaction([
      prisma.user.count(),
      prisma.course.count(),
      prisma.examination.count(),
      prisma.examinationSession.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.securityIncident.count({ where: { status: { in: ['NEW', 'UNDER_REVIEW', 'INVESTIGATING'] } } }),
      prisma.digitalEvidence.count(),
    ]);

  return sendSuccess(
    res,
    {
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
      memoryUsageMb: Number((process.memoryUsage().rss / 1_048_576).toFixed(1)),
      metrics: { users, courses, exams, activeSessions, openIncidents, evidenceCount },
      timestamp: new Date().toISOString(),
    },
    'Platform health summary'
  );
}
