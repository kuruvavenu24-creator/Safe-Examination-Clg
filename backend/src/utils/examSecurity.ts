import crypto from 'node:crypto';
import type { QuestionType } from '@prisma/client';

// Deterministic SHA-256-seeded Fisher-Yates shuffle ensures reproducible ordering
// per examination session when re-fetched or audited.
export function seededShuffle<T>(items: T[], seed: string): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const hash = crypto.createHash('sha256').update(`${seed}:${i}`).digest();
    const randomUint = hash.readUInt32BE(0);
    const j = randomUint % (i + 1);
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

export interface RawQuestionForStudent {
  id: number;
  type: QuestionType;
  prompt: string;
  marks: { toString(): string } | number;
  difficulty: string;
  topic: string | null;
  options: Array<{
    id: number;
    optionText: string;
    isCorrect?: boolean;
    displayOrder: number;
  }>;
  explanation?: string | null;
}

// Explicit projection guarantees answer keys (isCorrect, explanation) never leave
// the backend on any student-facing API response.
export function toStudentQuestionDto(question: RawQuestionForStudent, optionOrder?: number[]) {
  const optionsMap = new Map(question.options.map((opt) => [opt.id, opt]));
  const orderedOptions = optionOrder
    ? optionOrder
        .map((id) => optionsMap.get(id))
        .filter((opt): opt is NonNullable<typeof opt> => Boolean(opt))
    : [...question.options].sort((a, b) => a.displayOrder - b.displayOrder);

  return {
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    marks: Number(question.marks),
    difficulty: question.difficulty,
    topic: question.topic,
    options: orderedOptions.map((opt) => ({
      id: opt.id,
      optionText: opt.optionText,
    })),
  };
}

export interface ScoreEvaluationInput {
  type: QuestionType;
  marks: number;
  negativeMarks: number;
  examNegativeRatio: number;
  correctOptionIds: number[];
  selectedOptionIds: number[];
  descriptiveMarksAwarded?: number | null;
}

export function evaluateAnswerScore(input: ScoreEvaluationInput): {
  rawEarned: number;
  negativeDeducted: number;
  pendingManual: boolean;
} {
  if (input.type === 'DESCRIPTIVE') {
    if (input.descriptiveMarksAwarded === null || input.descriptiveMarksAwarded === undefined) {
      return { rawEarned: 0, negativeDeducted: 0, pendingManual: true };
    }
    const bounded = Math.max(0, Math.min(input.marks, input.descriptiveMarksAwarded));
    return { rawEarned: bounded, negativeDeducted: 0, pendingManual: false };
  }

  if (input.selectedOptionIds.length === 0) {
    return { rawEarned: 0, negativeDeducted: 0, pendingManual: false };
  }

  const expectedSet = new Set(input.correctOptionIds);
  const selectedSet = new Set(input.selectedOptionIds);
  const exactMatch =
    expectedSet.size === selectedSet.size &&
    Array.from(expectedSet).every((id) => selectedSet.has(id));

  if (exactMatch) {
    return { rawEarned: input.marks, negativeDeducted: 0, pendingManual: false };
  }

  const penalty =
    input.negativeMarks > 0
      ? input.negativeMarks
      : Number((input.marks * input.examNegativeRatio).toFixed(2));
  return { rawEarned: 0, negativeDeducted: penalty, pendingManual: false };
}
