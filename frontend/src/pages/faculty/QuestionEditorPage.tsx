import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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
import { createQuestion, fetchCourses } from '@/services/examService';
import type { CourseItem, QuestionDifficulty, QuestionType } from '@/types/exam';

interface DraftOption {
  optionText: string;
  isCorrect: boolean;
}

export function QuestionEditorPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [courseId, setCourseId] = useState('');
  const [type, setType] = useState<QuestionType>('MCQ');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('MEDIUM');
  const [prompt, setPrompt] = useState('');
  const [marks, setMarks] = useState('2');
  const [negativeMarks, setNegativeMarks] = useState('0');
  const [topic, setTopic] = useState('');
  const [explanation, setExplanation] = useState('');
  const [options, setOptions] = useState<DraftOption[]>([
    { optionText: '', isCorrect: true },
    { optionText: '', isCorrect: false },
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchCourses()
      .then((list) => {
        setCourses(list);
        if (list.length > 0) setCourseId(String(list[0].id));
      })
      .catch(() => {});
  }, []);

  const handleToggleCorrect = (index: number) => {
    setOptions((prev) =>
      prev.map((opt, idx) => {
        if (type === 'MCQ') {
          return { ...opt, isCorrect: idx === index };
        }
        return idx === index ? { ...opt, isCorrect: !opt.isCorrect } : opt;
      })
    );
  };

  const handleSave = async () => {
    if (!courseId || prompt.trim().length < 5) {
      pushToast({ title: 'Validation error', message: 'Select a course and enter the question text.', tone: 'warning' });
      return;
    }

    setSaving(true);
    try {
      await createQuestion({
        courseId: Number(courseId),
        type,
        prompt: prompt.trim(),
        marks: Number(marks),
        negativeMarks: Number(negativeMarks),
        difficulty,
        topic: topic.trim() || undefined,
        explanation: explanation.trim() || undefined,
        options:
          type === 'DESCRIPTIVE'
            ? []
            : options.map((opt, idx) => ({
                optionText: opt.optionText.trim(),
                isCorrect: opt.isCorrect,
                displayOrder: idx,
              })),
      });
      pushToast({ title: 'Question saved to bank', tone: 'success' });
      navigate('/faculty/questions');
    } catch (err) {
      pushToast({ title: 'Could not save question', message: extractApiError(err).message, tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <FacultyLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer
        title="Question Editor"
        subtitle="Create MCQ, multiple-select, or descriptive questions. Answer keys are never returned to student APIs."
        maxWidthClass="max-w-4xl"
      >
        <Card className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Course" htmlFor="q-course" required>
              <Select
                id="q-course"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                options={courses.map((c) => ({ value: String(c.id), label: `${c.code} — ${c.title}` }))}
                placeholder="Select course"
              />
            </FormField>
            <FormField label="Question type" htmlFor="q-type" required>
              <Select
                id="q-type"
                value={type}
                onChange={(e) => setType(e.target.value as QuestionType)}
                options={[
                  { value: 'MCQ', label: 'Multiple Choice (Single)' },
                  { value: 'MULTI_SELECT', label: 'Multiple Select' },
                  { value: 'DESCRIPTIVE', label: 'Descriptive' },
                ]}
              />
            </FormField>
            <FormField label="Difficulty" htmlFor="q-diff" required>
              <Select
                id="q-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)}
                options={[
                  { value: 'EASY', label: 'Easy' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'HARD', label: 'Hard' },
                ]}
              />
            </FormField>
          </div>

          <FormField label="Question prompt" htmlFor="q-prompt" required>
            <Textarea id="q-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} placeholder="Write the examination question clearly..." />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Marks" htmlFor="q-marks" required>
              <Input id="q-marks" type="number" min="0.5" step="0.5" value={marks} onChange={(e) => setMarks(e.target.value)} />
            </FormField>
            <FormField label="Negative marks" htmlFor="q-neg">
              <Input id="q-neg" type="number" min="0" step="0.25" value={negativeMarks} onChange={(e) => setNegativeMarks(e.target.value)} />
            </FormField>
            <FormField label="Topic" htmlFor="q-topic">
              <Input id="q-topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Cryptography" />
            </FormField>
          </div>

          {type !== 'DESCRIPTIVE' && (
            <div className="space-y-3 rounded-card border border-line bg-secondary/40 p-4">
              <div className="flex items-center justify-between">
                <p className="m-0 text-sm font-semibold text-ink">
                  Answer options ({type === 'MCQ' ? 'mark exactly one correct' : 'mark all correct'})
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setOptions((prev) => [...prev, { optionText: '', isCorrect: false }])}
                >
                  Add option
                </Button>
              </div>
              {options.map((opt, idx) => (
                <div key={idx} className="flex flex-col gap-2 rounded-control border border-line bg-surface p-3 sm:flex-row sm:items-center">
                  <Checkbox
                    checked={opt.isCorrect}
                    onChange={() => handleToggleCorrect(idx)}
                    label="Correct"
                  />
                  <Input
                    aria-label={`Option ${idx + 1} text`}
                    value={opt.optionText}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, optionText: e.target.value } : item))
                      )
                    }
                    placeholder={`Option ${idx + 1}`}
                  />
                  {options.length > 2 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove option ${idx + 1}`}
                      onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4 text-status-danger" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          <FormField
            label="Explanation (hidden from students during active exams)"
            htmlFor="q-explanation"
          >
            <Textarea id="q-explanation" value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={2} />
          </FormField>

          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => navigate('/faculty/questions')}>Cancel</Button>
            <Button isLoading={saving} onClick={() => void handleSave()}>Save question</Button>
          </div>
        </Card>
      </PageContainer>
    </FacultyLayout>
  );
}
