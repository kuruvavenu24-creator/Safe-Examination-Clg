import { describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/config/prisma.js';
import { finalizeSessionAttempt } from '../src/services/examSession.service.js';

vi.mock('../src/config/prisma.js', () => ({
  prisma: {
    $transaction: vi.fn(),
    auditLog: { findFirst: vi.fn(), create: vi.fn() },
  },
}));

describe('Examination session duplicate-submission and ownership guards', () => {
  it('rejects duplicate submission with 409 ALREADY_SUBMITTED when atomic update affects 0 rows', async () => {
    const txMock = {
      examinationSession: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue({
          id: 'sess-1',
          studentId: 42,
          status: 'SUBMITTED',
          receiptCode: 'SE-ABCDE12345',
          submittedAt: new Date('2026-12-19T09:00:00Z'),
        }),
      },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (cb: unknown) =>
      (cb as (tx: typeof txMock) => Promise<unknown>)(txMock)
    );

    await expect(
      finalizeSessionAttempt('sess-1', 42, 'SUBMITTED', '127.0.0.1')
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'ALREADY_SUBMITTED',
    });
  });

  it('rejects submission attempt by another student with 403 FORBIDDEN', async () => {
    const txMock = {
      examinationSession: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue({
          id: 'sess-1',
          studentId: 42,
          status: 'IN_PROGRESS',
          receiptCode: null,
          submittedAt: null,
        }),
      },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (cb: unknown) =>
      (cb as (tx: typeof txMock) => Promise<unknown>)(txMock)
    );

    await expect(
      finalizeSessionAttempt('sess-1', 99, 'SUBMITTED', '127.0.0.1')
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'FORBIDDEN',
    });
  });
});
