import crypto from 'node:crypto';
import type { AuditStatus } from '@prisma/client';

export const GENESIS_AUDIT_HASH = '0'.repeat(64);

export interface AuditHashPayload {
  sequenceNumber: number;
  actorId: number | null;
  actorRole: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  status: AuditStatus;
  ipAddress: string | null;
  details: unknown;
  createdAtIso: string;
  previousHash: string;
}

export function canonicalizeValue(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'boolean' || typeof value === 'number') {
    return JSON.stringify(value);
  }
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeValue(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    const pairs = keys.map((key) => `${JSON.stringify(key)}:${canonicalizeValue(record[key])}`);
    return `{${pairs.join(',')}}`;
  }
  return JSON.stringify(String(value));
}

export function computeAuditHash(payload: AuditHashPayload, hmacKey?: string): string {
  const canonical = canonicalizeValue({
    sequenceNumber: payload.sequenceNumber,
    actorId: payload.actorId,
    actorRole: payload.actorRole,
    action: payload.action,
    resourceType: payload.resourceType,
    resourceId: payload.resourceId,
    status: payload.status,
    ipAddress: payload.ipAddress,
    details: payload.details ?? null,
    createdAtIso: payload.createdAtIso,
    previousHash: payload.previousHash,
  });

  if (hmacKey && hmacKey.length >= 32) {
    return crypto.createHmac('sha256', hmacKey).update(canonical, 'utf8').digest('hex');
  }
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export interface VerifiableAuditEntry {
  sequenceNumber: number;
  actorId: number | null;
  actorRole: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  status: AuditStatus;
  ipAddress: string | null;
  detailsJson: unknown;
  createdAt: Date;
  previousHash: string;
  currentHash: string;
}

export interface AuditVerificationResult {
  valid: boolean;
  checkedCount: number;
  brokenSequenceNumber: number | null;
  reason: string | null;
}

export function verifyAuditChain(
  entries: VerifiableAuditEntry[],
  hmacKey?: string
): AuditVerificationResult {
  const sorted = [...entries].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  let expectedPreviousHash = GENESIS_AUDIT_HASH;

  for (let i = 0; i < sorted.length; i += 1) {
    const entry = sorted[i];
    if (entry.previousHash !== expectedPreviousHash) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenSequenceNumber: entry.sequenceNumber,
        reason: `Previous hash mismatch at sequence ${entry.sequenceNumber}`,
      };
    }

    const expectedCurrentHash = computeAuditHash(
      {
        sequenceNumber: entry.sequenceNumber,
        actorId: entry.actorId,
        actorRole: entry.actorRole,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId,
        status: entry.status,
        ipAddress: entry.ipAddress,
        details: entry.detailsJson,
        createdAtIso: entry.createdAt.toISOString(),
        previousHash: entry.previousHash,
      },
      hmacKey
    );

    if (entry.currentHash !== expectedCurrentHash) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenSequenceNumber: entry.sequenceNumber,
        reason: `Current hash mismatch at sequence ${entry.sequenceNumber}`,
      };
    }

    expectedPreviousHash = entry.currentHash;
  }

  return {
    valid: true,
    checkedCount: sorted.length,
    brokenSequenceNumber: null,
    reason: null,
  };
}
