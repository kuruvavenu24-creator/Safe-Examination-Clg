import { describe, expect, it } from 'vitest';
import { evaluateAnswerScore, seededShuffle, toStudentQuestionDto } from '../src/utils/examSecurity.js';
import { createExaminationSchema, createQuestionSchema } from '../src/validators/exam.validators.js';

describe('Examination security, randomization and scoring', () => {
  it('strips answer keys and explanations from student question DTOs', () => {
    const dto = toStudentQuestionDto(
      {
        id: 10,
        type: 'MCQ',
        prompt: 'Which cipher provides authenticated encryption?',
        marks: 2,
        difficulty: 'MEDIUM',
        topic: 'Cryptography',
        explanation: 'AES-GCM combines confidentiality and integrity tag verification.',
        options: [
          { id: 1, optionText: 'AES-256-ECB', isCorrect: false, displayOrder: 1 },
          { id: 2, optionText: 'AES-256-GCM', isCorrect: true, displayOrder: 2 },
        ],
      },
      [2, 1]
    );

    expect(dto.options.map((o) => o.id)).toEqual([2, 1]);
    expect('explanation' in dto).toBe(false);
    expect('isCorrect' in dto.options[0]).toBe(false);
    expect(JSON.stringify(dto)).not.toContain('isCorrect');
    expect(JSON.stringify(dto)).not.toContain('explanation');
  });

  it('produces reproducible deterministic shuffle orders for the same session seed', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const run1 = seededShuffle(input, 'exam-12:session-abc');
    const run2 = seededShuffle(input, 'exam-12:session-abc');
    const other = seededShuffle(input, 'exam-12:session-xyz');

    expect(run1).toEqual(run2);
    expect([...run1].sort((a, b) => a - b)).toEqual(input);
    expect(run1).not.toEqual(other);
  });

  it('scores MCQ, multi-select and descriptive answers with negative marking', () => {
    expect(
      evaluateAnswerScore({
        type: 'MCQ',
        marks: 4,
        negativeMarks: 1,
        examNegativeRatio: 0,
        correctOptionIds: [2],
        selectedOptionIds: [2],
      })
    ).toEqual({ rawEarned: 4, negativeDeducted: 0, pendingManual: false });

    expect(
      evaluateAnswerScore({
        type: 'MULTI_SELECT',
        marks: 4,
        negativeMarks: 0,
        examNegativeRatio: 0.25,
        correctOptionIds: [1, 3],
        selectedOptionIds: [1],
      })
    ).toEqual({ rawEarned: 0, negativeDeducted: 1, pendingManual: false });

    expect(
      evaluateAnswerScore({
        type: 'DESCRIPTIVE',
        marks: 10,
        negativeMarks: 0,
        examNegativeRatio: 0,
        correctOptionIds: [],
        selectedOptionIds: [],
      })
    ).toEqual({ rawEarned: 0, negativeDeducted: 0, pendingManual: true });
  });

  it('validates question correctness rules and examination schedules', () => {
    expect(
      createQuestionSchema.safeParse({
        courseId: 1,
        type: 'MCQ',
        prompt: 'Sample MCQ question with two correct?',
        marks: 2,
        options: [
          { optionText: 'A', isCorrect: true },
          { optionText: 'B', isCorrect: true },
        ],
      }).success
    ).toBe(false);

    expect(
      createExaminationSchema.safeParse({
        courseId: 1,
        title: 'Midterm Security Exam',
        startTime: '2026-12-20T10:00:00.000Z',
        endTime: '2026-12-20T09:00:00.000Z',
        durationMinutes: 60,
        totalMarks: 50,
      }).success
    ).toBe(false);
  });
});
