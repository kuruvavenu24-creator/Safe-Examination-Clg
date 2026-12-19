import { useEffect, useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { api, extractApiError } from '@/services/api';
import type { UserRole } from '@/types/auth';

interface AdminUserRow {
  id: number;
  fullName: string;
  email: string;
  status: 'ACTIVE' | 'LOCKED' | 'DISABLED';
  roles: UserRole[];
  mfaEnabled: boolean;
  lastLoginAt: string | null;
}

export function AdminUsersPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'STUDENT' as UserRole });
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ data: AdminUserRow[] }>('/users');
      setUsers(data.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const handleCreate = async () => {
    setSaving(true);
    try {
      await api.post('/users', {
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        roles: [form.role],
      });
      pushToast({ title: 'User account created', tone: 'success' });
      setOpen(false);
      setForm({ fullName: '', email: '', password: '', role: 'STUDENT' });
      await loadUsers();
    } catch (err) {
      pushToast({ title: 'Create failed', message: extractApiError(err).message, tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusToggle = async (row: AdminUserRow) => {
    const nextStatus = row.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    try {
      await api.patch(`/users/${row.id}/status`, { status: nextStatus });
      pushToast({ title: `Account marked ${nextStatus}`, tone: 'success' });
      await loadUsers();
    } catch (err) {
      pushToast({ title: 'Status update failed', message: extractApiError(err).message, tone: 'danger' });
    }
  };

  const columns: TableColumn<AdminUserRow>[] = [
    { key: 'name', header: 'Name', render: (u) => <div><p className="m-0 font-semibold text-ink">{u.fullName}</p><p className="m-0 text-xs text-ink-muted">{u.email}</p></div> },
    { key: 'roles', header: 'Roles', render: (u) => <div className="flex flex-wrap gap-1">{u.roles.map((r) => <Badge key={r} tone="primary">{r}</Badge>)}</div> },
    { key: 'mfa', header: 'MFA', render: (u) => <Badge tone={u.mfaEnabled ? 'success' : 'neutral'}>{u.mfaEnabled ? 'Enabled' : 'Off'}</Badge> },
    { key: 'status', header: 'Status', render: (u) => <Badge tone={u.status === 'ACTIVE' ? 'success' : u.status === 'LOCKED' ? 'warning' : 'danger'}>{u.status}</Badge> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (u) => (
        <Button size="sm" variant="outline" onClick={() => void handleStatusToggle(u)}>
          {u.status === 'ACTIVE' ? 'Disable' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <FacultyLayout mode="admin" userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="User Management"
        subtitle="Manage student, faculty, administrator, and security accounts."
        actions={<Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>Add User</Button>}
      >
        {error ? (
          <ErrorState message={error} onRetry={() => void loadUsers()} />
        ) : (
          <DataTable
            columns={columns}
            rows={users}
            rowKey={(u) => u.id}
            isLoading={loading}
            emptyState={<EmptyState icon={<Users className="h-6 w-6" />} title="No users found" description="Create institutional accounts to get started." />}
          />
        )}

        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Create user account"
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button isLoading={saving} onClick={() => void handleCreate()}>Create</Button>
            </>
          }
        >
          <div className="space-y-4">
            <FormField label="Full name" htmlFor="u-name" required><Input id="u-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></FormField>
            <FormField label="Email" htmlFor="u-email" required><Input id="u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
            <FormField label="Temporary password (10+ chars)" htmlFor="u-pass" required><Input id="u-pass" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></FormField>
            <FormField label="Role" htmlFor="u-role" required>
              <Select
                id="u-role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                options={[
                  { value: 'STUDENT', label: 'Student' },
                  { value: 'FACULTY', label: 'Faculty' },
                  { value: 'ADMIN', label: 'Administrator' },
                  { value: 'SECURITY', label: 'Security Personnel' },
                ]}
              />
            </FormField>
          </div>
        </Modal>
      </PageContainer>
    </FacultyLayout>
  );
}
