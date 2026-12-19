import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { extractApiError } from '@/services/api';
import { fetchCourses } from '@/services/examService';
import type { CourseItem } from '@/types/exam';

export function StudentCoursesPage() {
  const { user, logout } = useAuth();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      setCourses(await fetchCourses());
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
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer title="My Courses" subtitle="Courses in which you are currently enrolled.">
        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading courses..." /></div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : courses.length === 0 ? (
          <EmptyState icon={<BookOpen className="h-6 w-6" />} title="No courses enrolled" description="Contact your faculty coordinator for enrollment." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Card
                key={course.id}
                title={course.title}
                subtitle={`${course.code} • ${course.department.name}`}
                headerAction={<Badge tone="info">{course.semester}</Badge>}
              >
                <p className="m-0 text-sm text-ink-muted">
                  {course.description || 'Assigned academic course.'}
                </p>
                <p className="mt-3 mb-0 text-xs font-medium text-primary tabular-nums">
                  {course._count?.examinations ?? 0} examinations linked
                </p>
              </Card>
            ))}
          </div>
        )}
      </PageContainer>
    </StudentLayout>
  );
}
