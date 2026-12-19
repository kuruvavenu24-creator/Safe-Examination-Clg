import { useEffect, useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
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
import { extractApiError } from '@/services/api';
import { createCourse, fetchCourses, fetchDepartments } from '@/services/examService';
import type { CourseItem, DepartmentItem } from '@/types/exam';

export function FacultyCoursesPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ code: '', title: '', semester: 'Fall 2026', departmentId: '' });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [courseList, deptList] = await Promise.all([fetchCourses(), fetchDepartments()]);
      setCourses(courseList);
      setDepartments(deptList);
      if (deptList.length > 0 && !form.departmentId) {
        setForm((prev) => ({ ...prev, departmentId: String(deptList[0].id) }));
      }
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async () => {
    if (!form.code || !form.title || !form.departmentId) return;
    setSubmitting(true);
    try {
      await createCourse({
        code: form.code,
        title: form.title,
        semester: form.semester,
        departmentId: Number(form.departmentId),
      });
      pushToast({ title: 'Course created', tone: 'success' });
      setCreateOpen(false);
      setForm({ code: '', title: '', semester: 'Fall 2026', departmentId: form.departmentId });
      await loadData();
    } catch (err) {
      pushToast({ title: 'Unable to create course', message: extractApiError(err).message, tone: 'danger' });
    } finally {
      setSubmitting(false);
    }
  };

  const columns: TableColumn<CourseItem>[] = [
    { key: 'code', header: 'Code', render: (c) => <span className="font-semibold text-primary">{c.code}</span> },
    { key: 'title', header: 'Course Title', render: (c) => c.title },
    { key: 'dept', header: 'Department', render: (c) => c.department.name },
    { key: 'semester', header: 'Semester', render: (c) => <Badge tone="info">{c.semester}</Badge> },
    { key: 'students', header: 'Enrolled', align: 'right', render: (c) => <span className="tabular-nums">{c._count?.enrollments ?? 0}</span> },
    { key: 'exams', header: 'Exams', align: 'right', render: (c) => <span className="tabular-nums">{c._count?.examinations ?? 0}</span> },
  ];

  return (
    <FacultyLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Assigned Courses"
        subtitle="Manage courses assigned to your faculty account."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New Course
          </Button>
        }
      >
        {error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : (
          <DataTable
            columns={columns}
            rows={courses}
            rowKey={(c) => c.id}
            isLoading={loading}
            caption="Assigned faculty courses"
            emptyState={
              <EmptyState
                icon={<BookOpen className="h-6 w-6" />}
                title="No courses assigned yet"
                description="Create a course or ask an administrator to assign an existing course."
              />
            }
          />
        )}

        <Modal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          title="Create course"
          description="New courses created by faculty are automatically scoped to your assignment."
          footer={
            <>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button isLoading={submitting} onClick={() => void handleCreate()}>Create</Button>
            </>
          }
        >
          <div className="space-y-4">
            <FormField label="Course code" htmlFor="course-code" required>
              <Input id="course-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CS401" />
            </FormField>
            <FormField label="Course title" htmlFor="course-title" required>
              <Input id="course-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Cybersecurity Foundations" />
            </FormField>
            <FormField label="Semester" htmlFor="course-semester" required>
              <Input id="course-semester" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} />
            </FormField>
            <FormField label="Department" htmlFor="course-dept" required>
              <Select
                id="course-dept"
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                options={departments.map((d) => ({ value: String(d.id), label: `${d.code} — ${d.name}` }))}
                placeholder="Select department"
              />
            </FormField>
          </div>
        </Modal>
      </PageContainer>
    </FacultyLayout>
  );
}
