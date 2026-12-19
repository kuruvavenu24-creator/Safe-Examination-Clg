export type UserRole = 'STUDENT' | 'FACULTY' | 'ADMIN' | 'SECURITY';

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  departmentId: number | null;
  roles: UserRole[];
  permissions: string[];
  mfaEnabled: boolean;
}

export interface AuthSessionResponse {
  user: AuthUser;
  csrfToken: string;
  mfaRequired: boolean;
  expiresAt?: string;
}

export function getHomePathForRoles(roles: UserRole[]): string {
  if (roles.includes('SECURITY')) return '/security/dashboard';
  if (roles.includes('ADMIN')) return '/admin/dashboard';
  if (roles.includes('FACULTY')) return '/faculty/dashboard';
  if (roles.includes('STUDENT')) return '/student/dashboard';
  return '/login';
}
