import { z } from 'zod';

export const startSessionSchema = z.object({
  examinationId: z.number().int().positive(),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().trim().min(5).max(64),
});

export const saveAnswerSchema = z.object({
  questionId: z.number().int().positive(),
  selectedOptionIds: z.array(z.number().int().positive()).max(20).optional(),
  descriptiveText: z.string().max(15000).nullable().optional(),
  isMarkedForReview: z.boolean().optional(),
});

export const evaluateAnswerSchema = z.object({
  questionId: z.number().int().positive(),
  marksAwarded: z.number().min(0).max(100),
  evaluatorComment: z.string().max(2000).optional(),
});

export const publishResultsSchema = z.object({
  examinationId: z.number().int().positive(),
  publish: z.boolean().default(true),
});
