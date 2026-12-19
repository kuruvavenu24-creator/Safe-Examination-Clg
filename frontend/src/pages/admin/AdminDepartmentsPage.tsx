import { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { extractApiError } from '@/services/api';
import { createDepartment, fetchDepartments } from '@/services/examService';
import type { DepartmentItem } from '@/types/exam';

export function AdminDepartmentsPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      setDepartments(await fetchDepartments());
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreate = async () => {
    setSaving(true);
    try {
      await createDepartment({ code, name });
      pushToast({ title: 'Department added', tone: 'success' });
      setOpen(false);
      setCode('');
      setName('');
      await loadData();
    } catch (err) {
      pushToast({ title: 'Create failed', message: extractApiError(err).message, tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const columns: TableColumn<DepartmentItem>[] = [
    { key: 'code', header: 'Code', render: (d) => <span className="font-semibold text-primary">{d.code}</span> },
    { key: 'name', header: 'Department Name', render: (d) => d.name },
    { key: 'users', header: 'Users', align: 'right', render: (d) => <span className="tabular-nums">{d._count?.users ?? 0}</span> },
    { key: 'courses', header: 'Courses', align: 'right', render: (d) => <span className="tabular-nums">{d._count?.courses ?? 0}</span> },
  ];

  return (
    <FacultyLayout mode="admin" userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Departments"
        subtitle="Organize institutional departments, courses, and users."
        actions={<Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>Add Department</Button>}
      >
        {error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : (
          <DataTable
            columns={columns}
            rows={departments}
            rowKey={(d) => d.id}
            isLoading={loading}
            emptyState={<EmptyState icon={<Building2 className="h-6 w-6" />} title="No departments" description="Create your first academic department." />}
          />
        )}
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Add department"
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button isLoading={saving} onClick={() => void handleCreate()}>Create</Button>
            </>
          }
        >
          <div className="space-y-4">
            <FormField label="Department code" htmlFor="dept-code" required><Input id="dept-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CSE" /></FormField>
            <FormField label="Department name" htmlFor="dept-name" required><Input id="dept-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Computer Science & Engineering" /></FormField>
          </div>
        </Modal>
      </PageContainer>
    </FacultyLayout>
  );
}
