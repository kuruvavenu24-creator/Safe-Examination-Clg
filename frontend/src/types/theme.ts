export type PortalTheme = 'student' | 'faculty' | 'security';

export const PORTAL_THEME_MAP: Record<string, PortalTheme> = {
  public: 'student',
  auth: 'student',
  student: 'student',
  faculty: 'faculty',
  adminManagement: 'faculty',
  adminSecurity: 'security',
  security: 'security',
};
