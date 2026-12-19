import type { AuditStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import {
  GENESIS_AUDIT_HASH,
  computeAuditHash,
  verifyAuditChain,
  type AuditVerificationResult,
} from '../security/auditHash.js';

export interface RecordAuditInput {
  actorId?: number | null;
  actorRole?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  status: AuditStatus;
  ipAddress?: string | null;
  details?: Record<string, unknown> | null;
}

function getAuditKey(): string | undefined {
  const key = process.env.AUDIT_HMAC_KEY;
  if (!key || key.includes('REPLACE_WITH_') || key.length < 32) {
    return undefined;
  }
  return key;
}

export async function recordAuditEvent(input: RecordAuditInput) {
  const createdAt = new Date();
  const hmacKey = getAuditKey();

  return prisma.$transaction(async (tx) => {
    const latest = await tx.auditLog.findFirst({
      orderBy: { sequenceNumber: 'desc' },
      select: { sequenceNumber: true, currentHash: true },
    });

    const sequenceNumber = (latest?.sequenceNumber ?? 0) + 1;
    const previousHash = latest?.currentHash ?? GENESIS_AUDIT_HASH;
    const details = input.details ?? null;

    const currentHash = computeAuditHash(
      {
        sequenceNumber,
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        status: input.status,
        ipAddress: input.ipAddress ?? null,
        details,
        createdAtIso: createdAt.toISOString(),
        previousHash,
      },
      hmacKey
    );

    return tx.auditLog.create({
      data: {
        sequenceNumber,
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        status: input.status,
        ipAddress: input.ipAddress ?? null,
        detailsJson: details ? (details as Prisma.InputJsonValue) : undefined,
        previousHash,
        currentHash,
        createdAt,
      },
    });
  });
}

export async function verifyStoredAuditChain(): Promise<AuditVerificationResult> {
  const logs = await prisma.auditLog.findMany({
    orderBy: { sequenceNumber: 'asc' },
  });
  return verifyAuditChain(logs, getAuditKey());
}
