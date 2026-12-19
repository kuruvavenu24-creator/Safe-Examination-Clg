import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { api, extractApiError } from '@/services/api';

interface RoleWithPerms {
  id: number;
  name: string;
  description: string;
  userCount: number;
  permissions: Array<{ id: number; code: string; module: string; description: string }>;
}

export function AdminRolesPage() {
  const { user, logout } = useAuth();
  const [roles, setRoles] = useState<RoleWithPerms[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ data: RoleWithPerms[] }>('/roles');
      setRoles(data.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  return (
    <FacultyLayout mode="admin" userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Roles & Permissions Matrix"
        subtitle="Backend-enforced role definitions and assigned granular permissions."
      >
        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading roles..." /></div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : roles.length === 0 ? (
          <EmptyState icon={<Shield className="h-6 w-6" />} title="No roles configured" description="Run the development seed or initialize role records." />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {roles.map((role) => (
              <Card
                key={role.id}
                title={role.name}
                subtitle={role.description}
                headerAction={<Badge tone="info">{role.userCount} users</Badge>}
              >
                <div className="flex flex-wrap gap-1.5">
                  {role.permissions.map((perm) => (
                    <Badge key={perm.id} tone="neutral" withIcon={false}>
                      {perm.code}
                    </Badge>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageContainer>
    </FacultyLayout>
  );
}
