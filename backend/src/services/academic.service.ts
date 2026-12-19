import { prisma } from '../config/prisma.js';
import { assertFacultyAssigned, hasRole } from '../middleware/ownership.js';
import type { AuthenticatedUser } from '../types/auth.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEvent } from './audit.service.js';

export async function listDepartments() {
  return prisma.department.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { users: true, courses: true } } },
  });
}

export async function createDepartment(
  input: { code: string; name: string; headUserId?: number | null },
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  const existing = await prisma.department.findUnique({ where: { code: input.code } });
  if (existing) {
    throw new ApiError(409, 'DEPARTMENT_EXISTS', 'Department code already exists');
  }
  const dept = await prisma.department.create({ data: input });
  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'DEPARTMENT_CREATED',
    resourceType: 'department',
    resourceId: String(dept.id),
    status: 'SUCCESS',
    ipAddress,
    details: { code: dept.code },
  }).catch(() => {});
  return dept;
}

export async function listCoursesForUser(user: AuthenticatedUser) {
  if (hasRole(user, 'ADMIN')) {
    return prisma.course.findMany({
      orderBy: { code: 'asc' },
      include: {
        department: { select: { id: true, code: true, name: true } },
        facultyAssignments: {
          include: { faculty: { select: { id: true, fullName: true, email: true } } },
        },
        _count: { select: { enrollments: true, examinations: true, questions: true } },
      },
    });
  }

  if (hasRole(user, 'FACULTY')) {
    return prisma.course.findMany({
      where: { facultyAssignments: { some: { facultyId: user.id } } },
      orderBy: { code: 'asc' },
      include: {
        department: { select: { id: true, code: true, name: true } },
        facultyAssignments: {
          include: { faculty: { select: { id: true, fullName: true, email: true } } },
        },
        _count: { select: { enrollments: true, examinations: true, questions: true } },
      },
    });
  }

  return prisma.course.findMany({
    where: { enrollments: { some: { studentId: user.id } }, isActive: true },
    orderBy: { code: 'asc' },
    include: {
      department: { select: { id: true, code: true, name: true } },
      facultyAssignments: {
        include: { faculty: { select: { id: true, fullName: true } } },
      },
      _count: { select: { examinations: true } },
    },
  });
}

export async function createCourse(
  input: {
    code: string;
    title: string;
    description?: string;
    departmentId: number;
    semester: string;
  },
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  const existing = await prisma.course.findUnique({ where: { code: input.code } });
  if (existing) {
    throw new ApiError(409, 'COURSE_EXISTS', 'Course code already exists');
  }

  const course = await prisma.course.create({
    data: {
      ...input,
      ...(hasRole(actor, 'FACULTY') && !hasRole(actor, 'ADMIN')
        ? { facultyAssignments: { create: { facultyId: actor.id } } }
        : {}),
    },
    include: { department: { select: { id: true, code: true, name: true } } },
  });

  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'COURSE_CREATED',
    resourceType: 'course',
    resourceId: String(course.id),
    status: 'SUCCESS',
    ipAddress,
    details: { code: course.code },
  }).catch(() => {});

  return course;
}

export async function assignFacultyToCourse(
  courseId: number,
  facultyId: number,
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  const target = await prisma.user.findUnique({
    where: { id: facultyId },
    include: { userRoles: { include: { role: true } } },
  });
  if (!target || !target.userRoles.some((ur) => ur.role.name === 'FACULTY')) {
    throw new ApiError(400, 'INVALID_FACULTY', 'Selected user does not hold the FACULTY role');
  }

  const assignment = await prisma.facultyAssignment.upsert({
    where: { courseId_facultyId: { courseId, facultyId } },
    update: {},
    create: { courseId, facultyId },
  });

  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'FACULTY_ASSIGNED',
    resourceType: 'course',
    resourceId: String(courseId),
    status: 'SUCCESS',
    ipAddress,
    details: { facultyId },
  }).catch(() => {});

  return assignment;
}

export async function enrollStudentsInCourse(
  courseId: number,
  studentIds: number[],
  actor: AuthenticatedUser,
  ipAddress?: string | null
) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { facultyAssignments: { select: { facultyId: true } } },
  });
  if (!course) {
    throw new ApiError(404, 'COURSE_NOT_FOUND', 'Course not found');
  }
  assertFacultyAssigned(
    actor,
    course.facultyAssignments.map((fa) => fa.facultyId)
  );

  const validStudents = await prisma.user.findMany({
    where: {
      id: { in: studentIds },
      userRoles: { some: { role: { name: 'STUDENT' } } },
    },
    select: { id: true },
  });
  const validIds = validStudents.map((s) => s.id);
  if (validIds.length === 0) {
    throw new ApiError(400, 'NO_VALID_STUDENTS', 'No valid student accounts provided');
  }

  const result = await prisma.courseEnrollment.createMany({
    data: validIds.map((studentId) => ({ courseId, studentId })),
    skipDuplicates: true,
  });

  await recordAuditEvent({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: 'STUDENTS_ENROLLED',
    resourceType: 'course',
    resourceId: String(courseId),
    status: 'SUCCESS',
    ipAddress,
    details: { requested: studentIds.length, added: result.count },
  }).catch(() => {});

  return { courseId, enrolledCount: result.count };
}

export async function listCourseStudents(courseId: number, actor: AuthenticatedUser) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { facultyAssignments: { select: { facultyId: true } } },
  });
  if (!course) {
    throw new ApiError(404, 'COURSE_NOT_FOUND', 'Course not found');
  }
  assertFacultyAssigned(
    actor,
    course.facultyAssignments.map((fa) => fa.facultyId)
  );

  const enrollments = await prisma.courseEnrollment.findMany({
    where: { courseId },
    orderBy: { enrolledAt: 'desc' },
    include: {
      student: {
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true,
          department: { select: { code: true, name: true } },
        },
      },
    },
  });

  return enrollments.map((e) => ({ ...e.student, enrolledAt: e.enrolledAt }));
}
