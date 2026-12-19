import type { RoleName } from '@prisma/client';

export interface PermissionDefinition {
  code: string;
  module: string;
  description: string;
}

export const PERMISSION_CATALOG: PermissionDefinition[] = [
  { code: 'user:read', module: 'admin', description: 'View user accounts' },
  { code: 'user:manage', module: 'admin', description: 'Create, update, lock or disable user accounts' },
  { code: 'role:manage', module: 'admin', description: 'Manage roles and role permissions' },
  { code: 'department:manage', module: 'admin', description: 'Manage departments' },
  { code: 'platform:configure', module: 'admin', description: 'Configure platform settings and policies' },
  { code: 'platform:health', module: 'admin', description: 'View platform health diagnostics' },

  { code: 'course:read:own', module: 'academic', description: 'View enrolled or assigned courses' },
  { code: 'course:manage', module: 'academic', description: 'Manage assigned courses and enrollments' },

  { code: 'question:manage', module: 'examination', description: 'Create and update questions in assigned courses' },
  { code: 'exam:create', module: 'examination', description: 'Create and schedule examinations' },
  { code: 'exam:read:assigned', module: 'examination', description: 'View assigned examinations' },
  { code: 'exam:take', module: 'examination', description: 'Start, answer and submit eligible examinations' },
  { code: 'exam:evaluate', module: 'examination', description: 'Evaluate descriptive answers and publish results' },
  { code: 'result:read:own', module: 'examination', description: 'View own published examination results' },
  { code: 'report:academic', module: 'examination', description: 'Generate academic and exam reports for assigned courses' },

  { code: 'proctoring:configure', module: 'proctoring', description: 'Configure monitoring policies' },
  { code: 'proctoring:review', module: 'proctoring', description: 'Review screenshots, activity logs and flagged sessions' },
  { code: 'proctoring:upload:own', module: 'proctoring', description: 'Upload authorized monitoring artifacts for own active session' },

  { code: 'audit:read', module: 'security', description: 'Read system audit logs' },
  { code: 'audit:verify', module: 'security', description: 'Run audit log hash-chain integrity verification' },
  { code: 'incident:read', module: 'security', description: 'View security incidents' },
  { code: 'incident:manage', module: 'security', description: 'Create, assign, update and close security incidents' },
  { code: 'evidence:read', module: 'forensics', description: 'Access authorized digital evidence records' },
  { code: 'evidence:manage', module: 'forensics', description: 'Register evidence, manage notes, retention and legal holds' },
  { code: 'evidence:verify', module: 'forensics', description: 'Verify digital evidence SHA-256 digests' },
  { code: 'security:monitor', module: 'security', description: 'Access SOC dashboards, anomalies and live security feeds' },
  { code: 'security:test', module: 'security', description: 'Run authorized local security verification checks' },
  { code: 'report:security', module: 'security', description: 'Generate security and forensic reports' },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleName, string[]> = {
  STUDENT: [
    'course:read:own',
    'exam:read:assigned',
    'exam:take',
    'result:read:own',
    'proctoring:upload:own',
  ],
  FACULTY: [
    'course:read:own',
    'course:manage',
    'question:manage',
    'exam:create',
    'exam:read:assigned',
    'exam:evaluate',
    'proctoring:configure',
    'proctoring:review',
    'report:academic',
  ],
  ADMIN: [
    'user:read',
    'user:manage',
    'role:manage',
    'department:manage',
    'platform:configure',
    'platform:health',
    'course:read:own',
    'course:manage',
    'proctoring:configure',
    'audit:read',
    'incident:read',
    'report:academic',
  ],
  SECURITY: [
    'audit:read',
    'audit:verify',
    'incident:read',
    'incident:manage',
    'evidence:read',
    'evidence:manage',
    'evidence:verify',
    'security:monitor',
    'security:test',
    'report:security',
    'platform:health',
  ],
};
