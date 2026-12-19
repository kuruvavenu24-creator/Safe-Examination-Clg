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
