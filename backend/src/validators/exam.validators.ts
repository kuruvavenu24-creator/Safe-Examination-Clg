import { QuestionDifficulty, QuestionType } from '@prisma/client';
import { z } from 'zod';

const optionInputSchema = z.object({
  optionText: z.string().trim().min(1, 'Option text is required').max(1000),
  isCorrect: z.boolean(),
  displayOrder: z.number().int().min(0).default(0),
});

export const createQuestionSchema = z
  .object({
    courseId: z.number().int().positive(),
    type: z.nativeEnum(QuestionType),
    prompt: z.string().trim().min(5, 'Question text is required').max(4000),
    marks: z.number().positive().max(100),
    negativeMarks: z.number().min(0).max(50).default(0),
    difficulty: z.nativeEnum(QuestionDifficulty).default(QuestionDifficulty.MEDIUM),
    topic: z.string().trim().max(120).optional(),
    explanation: z.string().trim().max(3000).optional(),
    options: z.array(optionInputSchema).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.type === QuestionType.MCQ) {
      if (data.options.length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'MCQ questions require at least 2 options',
        });
      }
      const correctCount = data.options.filter((opt) => opt.isCorrect).length;
      if (correctCount !== 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'MCQ questions must have exactly 1 correct option',
        });
      }
    }
    if (data.type === QuestionType.MULTI_SELECT) {
      if (data.options.length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'Multiple-select questions require at least 2 options',
        });
      }
      const correctCount = data.options.filter((opt) => opt.isCorrect).length;
      if (correctCount < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'Multiple-select questions must mark at least 1 correct option',
        });
      }
    }
  });

export const createExaminationSchema = z
  .object({
    courseId: z.number().int().positive(),
    monitoringPolicyId: z.number().int().positive().nullable().optional(),
    title: z.string().trim().min(3).max(180),
    description: z.string().trim().max(3000).optional(),
    instructions: z.string().trim().max(6000).optional(),
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
    durationMinutes: z.number().int().min(5).max(480),
    totalMarks: z.number().positive().max(1000),
    passingMarks: z.number().min(0).max(1000).default(0),
    negativeMarkingRatio: z.number().min(0).max(1).default(0),
    maxAttempts: z.number().int().min(1).max(10).default(1),
    randomizeQuestions: z.boolean().default(true),
    randomizeOptions: z.boolean().default(true),
  })
  .refine((data) => new Date(data.endTime).getTime() > new Date(data.startTime).getTime(), {
    message: 'End time must be after start time',
    path: ['endTime'],
  })
  .refine((data) => data.passingMarks <= data.totalMarks, {
    message: 'Passing marks cannot exceed total marks',
    path: ['passingMarks'],
  });

export const updateExaminationSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().max(3000).optional(),
  instructions: z.string().trim().max(6000).optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  totalMarks: z.number().positive().max(1000).optional(),
  passingMarks: z.number().min(0).max(1000).optional(),
  negativeMarkingRatio: z.number().min(0).max(1).optional(),
  maxAttempts: z.number().int().min(1).max(10).optional(),
  randomizeQuestions: z.boolean().optional(),
  randomizeOptions: z.boolean().optional(),
  monitoringPolicyId: z.number().int().positive().nullable().optional(),
  status: z.enum(['DRAFT', 'SCHEDULED', 'ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
});

export const attachQuestionsSchema = z.object({
  items: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        questionOrder: z.number().int().min(1),
        marksOverride: z.number().positive().max(100).nullable().optional(),
      })
    )
    .min(1),
});

export const assignExamStudentsSchema = z.object({
  studentIds: z.array(z.number().int().positive()).min(1).max(1000),
});
