import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { extractApiError } from '@/services/api';
import { createExamination, fetchCourses, fetchQuestions, updateExaminationPaper } from '@/services/examService';
import type { CourseItem, QuestionItem } from '@/types/exam';

function toLocalDatetimeInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ExamWizardPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const now = new Date();
  const later = new Date(now.getTime() + 2 * 60 * 60_000);

  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<number[]>([]);
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState(
    'Read every question carefully. Keep your exam tab active; repeated tab switches will flag the attempt for faculty review.'
  );
  const [startTime, setStartTime] = useState(toLocalDatetimeInput(now));
  const [endTime, setEndTime] = useState(toLocalDatetimeInput(later));
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [totalMarks, setTotalMarks] = useState('10');
  const [passingMarks, setPassingMarks] = useState('4');
  const [negativeMarkingRatio, setNegativeMarkingRatio] = useState('0');
  const [maxAttempts, setMaxAttempts] = useState('1');
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [randomizeOptions, setRandomizeOptions] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchCourses()
      .then((list) => {
        setCourses(list);
        if (list.length > 0) setCourseId(String(list[0].id));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!courseId) return;
    void fetchQuestions({ courseId: Number(courseId) })
      .then(setQuestions)
      .catch(() => {});
  }, [courseId]);

  const toggleQuestion = (id: number) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    if (!courseId || title.trim().length < 3) {
      pushToast({ title: 'Validation required', message: 'Choose a course and enter an exam title.', tone: 'warning' });
      return;
    }
    setSaving(true);
    try {
      const created = await createExamination({
        courseId: Number(courseId),
        title: title.trim(),
        description: description.trim() || undefined,
        instructions: instructions.trim() || undefined,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        durationMinutes: Number(durationMinutes),
        totalMarks: Number(totalMarks),
        passingMarks: Number(passingMarks),
        negativeMarkingRatio: Number(negativeMarkingRatio),
        maxAttempts: Number(maxAttempts),
        randomizeQuestions,
        randomizeOptions,
      });

      if (selectedQuestionIds.length > 0) {
        await updateExaminationPaper(
          created.id,
          selectedQuestionIds.map((questionId, idx) => ({ questionId, questionOrder: idx + 1 }))
        );
      }

      pushToast({ title: 'Examination created', tone: 'success' });
      navigate('/faculty/examinations');
    } catch (err) {
      pushToast({ title: 'Failed to create examination', message: extractApiError(err).message, tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <FacultyLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Create Examination"
        subtitle="Configure schedule, duration, attempts, randomization, and question paper."
        maxWidthClass="max-w-4xl"
      >
        <div className="space-y-5">
          <Card title="1. Examination Details" className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Course" htmlFor="exam-course" required>
                <Select
                  id="exam-course"
                  value={courseId}
                  onChange={(e) => {
                    setCourseId(e.target.value);
                    setSelectedQuestionIds([]);
                  }}
                  options={courses.map((c) => ({ value: String(c.id), label: `${c.code} — ${c.title}` }))}
                  placeholder="Select course"
                />
              </FormField>
              <FormField label="Examination title" htmlFor="exam-title" required>
                <Input id="exam-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Network Security Midterm" />
              </FormField>
            </div>
            <FormField label="Description" htmlFor="exam-desc">
              <Textarea id="exam-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
            <FormField label="Student instructions" htmlFor="exam-inst">
              <Textarea id="exam-inst" rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
            </FormField>
          </Card>

          <Card title="2. Schedule, Attempts & Scoring" className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Start time" htmlFor="exam-start" required>
                <Input id="exam-start" type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </FormField>
              <FormField label="End time" htmlFor="exam-end" required>
                <Input id="exam-end" type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <FormField label="Duration (min)" htmlFor="exam-dur" required>
                <Input id="exam-dur" type="number" min="5" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
              </FormField>
              <FormField label="Total marks" htmlFor="exam-total" required>
                <Input id="exam-total" type="number" min="1" value={totalMarks} onChange={(e) => setTotalMarks(e.target.value)} />
              </FormField>
              <FormField label="Pass marks" htmlFor="exam-pass">
                <Input id="exam-pass" type="number" min="0" value={passingMarks} onChange={(e) => setPassingMarks(e.target.value)} />
              </FormField>
              <FormField label="Neg. ratio (0-1)" htmlFor="exam-neg">
                <Input id="exam-neg" type="number" min="0" max="1" step="0.05" value={negativeMarkingRatio} onChange={(e) => setNegativeMarkingRatio(e.target.value)} />
              </FormField>
              <FormField label="Max attempts" htmlFor="exam-attempts">
                <Input id="exam-attempts" type="number" min="1" max="10" value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-6 pt-1">
              <Checkbox checked={randomizeQuestions} onChange={(e) => setRandomizeQuestions(e.target.checked)} label="Randomize question order per session" />
              <Checkbox checked={randomizeOptions} onChange={(e) => setRandomizeOptions(e.target.checked)} label="Randomize option order per session" />
            </div>
          </Card>

          <Card title={`3. Select Questions (${selectedQuestionIds.length} selected)`}>
            {questions.length === 0 ? (
              <p className="m-0 text-sm text-ink-muted">No active questions found for the selected course yet.</p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {questions.map((q) => (
                  <div key={q.id} className="rounded-control border border-line bg-secondary/35 p-3">
                    <Checkbox
                      checked={selectedQuestionIds.includes(q.id)}
                      onChange={() => toggleQuestion(q.id)}
                      label={q.prompt}
                      description={`${q.type} • ${q.difficulty} • ${q.marks} marks`}
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => navigate('/faculty/examinations')}>Cancel</Button>
            <Button isLoading={saving} onClick={() => void handleSubmit()}>Create Examination</Button>
          </div>
        </div>
      </PageContainer>
    </FacultyLayout>
  );
}
