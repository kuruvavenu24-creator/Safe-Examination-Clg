import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types/auth';

export interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  requiredPermission?: string;
  children: ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  requiredPermission,
  children,
}: ProtectedRouteProps) {
  const { user, mfaRequired, isLoading, hasRole, hasPermission } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center se-bg-ambient">
        <Spinner label="Verifying session..." size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (mfaRequired) {
    return <Navigate to="/mfa-verify" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(...allowedRoles)) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
