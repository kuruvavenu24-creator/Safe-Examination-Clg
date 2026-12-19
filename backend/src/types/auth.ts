import type { RoleName } from '@prisma/client';

export interface AuthenticatedUser {
  id: number;
  fullName: string;
  email: string;
  departmentId: number | null;
  roles: RoleName[];
  permissions: string[];
  mfaEnabled: boolean;
}

export interface AuthContext {
  sessionId: string;
  csrfTokenHash: string;
  mfaVerified: boolean;
  user: AuthenticatedUser;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
