export type PortalTheme = 'student' | 'faculty' | 'security';

export type PortalArea =
  | 'public'
  | 'auth'
  | 'student'
  | 'faculty'
  | 'adminManagement'
  | 'adminSecurity'
  | 'security';

export const PORTAL_THEME_MAP: Record<PortalArea, PortalTheme> = {
  public: 'student',
  auth: 'student',
  student: 'student',
  faculty: 'faculty',
  adminManagement: 'faculty',
  adminSecurity: 'security',
  security: 'security',
};

export function getThemeForArea(area: PortalArea): PortalTheme {
  return PORTAL_THEME_MAP[area];
}
