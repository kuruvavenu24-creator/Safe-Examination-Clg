import type { AuthenticatedUser } from '../types/auth.js';
import { ApiError } from '../utils/apiError.js';

export function hasRole(user: AuthenticatedUser, role: AuthenticatedUser['roles'][number]): boolean {
  return user.roles.includes(role);
}

export function assertStudentOwnsRecord(user: AuthenticatedUser, ownerStudentId: number): void {
  if (hasRole(user, 'ADMIN')) {
    return;
  }
  if (!hasRole(user, 'STUDENT') || user.id !== ownerStudentId) {
    throw new ApiError(403, 'FORBIDDEN', 'You cannot access another student record');
  }
}

export function assertFacultyAssigned(
  user: AuthenticatedUser,
  assignedFacultyIds: number[]
): void {
  if (hasRole(user, 'ADMIN')) {
    return;
  }
  if (!hasRole(user, 'FACULTY') || !assignedFacultyIds.includes(user.id)) {
    throw new ApiError(403, 'FORBIDDEN', 'You are not assigned to this course or examination');
  }
}

export function assertSelfOrAdmin(user: AuthenticatedUser, targetUserId: number): void {
  if (user.id === targetUserId || hasRole(user, 'ADMIN')) {
    return;
  }
  throw new ApiError(403, 'FORBIDDEN', 'You cannot access another user profile');
}
