import { useEffect, useState } from 'react';
import { Database, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { FilterBar } from '@/components/tables/FilterBar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { extractApiError } from '@/services/api';
import { archiveQuestion, fetchCourses, fetchQuestions } from '@/services/examService';
import type { CourseItem, QuestionItem, QuestionType } from '@/types/exam';

export function QuestionBankPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [qList, cList] = await Promise.all([
        fetchQuestions({
          courseId: courseFilter ? Number(courseFilter) : undefined,
          type: (typeFilter || undefined) as QuestionType | undefined,
          search: search.trim() || undefined,
        }),
        fetchCourses(),
      ]);
      setQuestions(qList);
      setCourses(cList);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseFilter, typeFilter]);

  const handleArchive = async (id: number) => {
    try {
      await archiveQuestion(id);
      pushToast({ title: 'Question archived', tone: 'success' });
      await loadData();
    } catch (err) {
      pushToast({ title: 'Failed to archive question', message: extractApiError(err).message, tone: 'danger' });
    }
  };

  const columns: TableColumn<QuestionItem>[] = [
    { key: 'prompt', header: 'Question', render: (q) => <p className="m-0 line-clamp-2 max-w-md">{q.prompt}</p> },
    { key: 'course', header: 'Course', render: (q) => q.course?.code ?? '-' },
    { key: 'type', header: 'Type', render: (q) => <Badge tone="primary">{q.type}</Badge> },
    { key: 'difficulty', header: 'Difficulty', render: (q) => <Badge tone={q.difficulty === 'HARD' ? 'danger' : q.difficulty === 'MEDIUM' ? 'warning' : 'success'}>{q.difficulty}</Badge> },
    { key: 'marks', header: 'Marks', align: 'right', render: (q) => <span className="tabular-nums">{q.marks}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (q) => (
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Archive question ${q.id}`}
          onClick={() => void handleArchive(q.id)}
          leftIcon={<Trash2 className="h-3.5 w-3.5 text-status-danger" />}
        >
          Archive
        </Button>
      ),
    },
  ];

  return (
    <FacultyLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Question Bank"
        subtitle="Manage MCQ, multiple-select, and descriptive questions scoped to your courses."
        actions={
          <Link to="/faculty/questions/editor">
            <Button leftIcon={<Plus className="h-4 w-4" />}>New Question</Button>
          </Link>
        }
      >
        <div className="space-y-4">
          <FilterBar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search question prompt..."
            onReset={() => {
              setSearch('');
              setCourseFilter('');
              setTypeFilter('');
            }}
          >
            <Select
              aria-label="Filter by course"
              className="w-44"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              options={courses.map((c) => ({ value: String(c.id), label: c.code }))}
              placeholder="All courses"
            />
            <Select
              aria-label="Filter by type"
              className="w-40"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={[
                { value: 'MCQ', label: 'MCQ' },
                { value: 'MULTI_SELECT', label: 'Multiple Select' },
                { value: 'DESCRIPTIVE', label: 'Descriptive' },
              ]}
              placeholder="All types"
            />
            <Button variant="outline" size="sm" onClick={() => void loadData()}>
              Apply
            </Button>
          </FilterBar>

          {error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : (
            <DataTable
              columns={columns}
              rows={questions}
              rowKey={(q) => q.id}
              isLoading={loading}
              emptyState={
                <EmptyState
                  icon={<Database className="h-6 w-6" />}
                  title="No questions found"
                  description="Add questions using the multi-type Question Editor to build examination papers."
                />
              }
            />
          )}
        </div>
      </PageContainer>
    </FacultyLayout>
  );
}
