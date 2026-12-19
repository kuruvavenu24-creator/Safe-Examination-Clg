import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchCurrentSession,
  loginRequest,
  logoutRequest,
  verifyMfaRequest,
} from '@/services/authService';
import type { AuthUser, UserRole } from '@/types/auth';

export function getHomePathForRoles(roles: UserRole[]): string {
  if (roles.includes('SECURITY')) return '/security/dashboard';
  if (roles.includes('ADMIN')) return '/admin/dashboard';
  if (roles.includes('FACULTY')) return '/faculty/dashboard';
  if (roles.includes('STUDENT')) return '/student/dashboard';
  return '/login';
}

interface AuthContextValue {
  user: AuthUser | null;
  mfaRequired: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ user: AuthUser; mfaRequired: boolean }>;
  completeMfa: (code: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const session = await fetchCurrentSession();
      setUser(session.user);
      setMfaRequired(session.mfaRequired);
    } catch {
      setUser(null);
      setMfaRequired(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const session = await loginRequest(email, password);
    setUser(session.user);
    setMfaRequired(session.mfaRequired);
    return { user: session.user, mfaRequired: session.mfaRequired };
  }, []);

  const completeMfa = useCallback(async (code: string) => {
    await verifyMfaRequest(code);
    setMfaRequired(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      setMfaRequired(false);
    }
  }, []);

  const hasRole = useCallback(
    (...roles: UserRole[]) => Boolean(user && roles.some((role) => user.roles.includes(role))),
    [user]
  );

  const hasPermission = useCallback(
    (permission: string) => Boolean(user?.permissions.includes(permission)),
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      mfaRequired,
      isLoading,
      login,
      completeMfa,
      logout,
      refreshSession,
      hasRole,
      hasPermission,
    }),
    [user, mfaRequired, isLoading, login, completeMfa, logout, refreshSession, hasRole, hasPermission]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
