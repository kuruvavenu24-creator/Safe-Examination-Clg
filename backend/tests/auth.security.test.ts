import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  GENESIS_AUDIT_HASH,
  computeAuditHash,
  verifyAuditChain,
} from '../src/security/auditHash.js';
import { decryptSensitive, encryptSensitive, safeEqualHex, sha256Hex } from '../src/security/crypto.js';
import {
  generateCsrfToken,
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  verifyPassword,
} from '../src/security/password.js';
import { computeTotpCode, generateTotpSecret, verifyTotpCode } from '../src/security/totp.js';
import { requireCsrf } from '../src/middleware/auth.js';
import { assertFacultyAssigned, assertStudentOwnsRecord } from '../src/middleware/ownership.js';
import { requirePermission, requireRole } from '../src/middleware/rbac.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import type { AuthenticatedUser } from '../src/types/auth.js';

const TEST_ENC_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const TEST_HMAC_KEY = 'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210';

const studentUser: AuthenticatedUser = {
  id: 101,
  fullName: 'Student One',
  email: 'student1@safeexam.edu',
  departmentId: 1,
  roles: ['STUDENT'],
  permissions: ['exam:take', 'result:read:own'],
  mfaEnabled: false,
};

const facultyUser: AuthenticatedUser = {
  id: 201,
  fullName: 'Faculty One',
  email: 'faculty1@safeexam.edu',
  departmentId: 1,
  roles: ['FACULTY'],
  permissions: ['exam:create', 'proctoring:review'],
  mfaEnabled: false,
};

describe('Authentication, cryptography and RBAC boundaries', () => {
  it('hashes and verifies passwords with bcrypt without returning plaintext', async () => {
    const hash = await hashPassword('StrongExam!2026');
    expect(hash).not.toBe('StrongExam!2026');
    expect(hash.startsWith('$2')).toBe(true);
    expect(await verifyPassword('StrongExam!2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPassword!1', hash)).toBe(false);
  });

  it('encrypts sensitive values with AES-256-GCM and rejects tampered ciphertext', () => {
    const secret = generateTotpSecret();
    const enc1 = encryptSensitive(secret, TEST_ENC_KEY);
    const enc2 = encryptSensitive(secret, TEST_ENC_KEY);

    // Unique random IV must produce distinct ciphertexts.
    expect(enc1).not.toBe(enc2);
    expect(decryptSensitive(enc1, TEST_ENC_KEY)).toBe(secret);

    const parts = enc1.split(':');
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3].slice(0, -2)}AA`;
    expect(() => decryptSensitive(tampered, TEST_ENC_KEY)).toThrow();
  });

  it('generates and verifies RFC 6238 TOTP codes safely', () => {
    const secret = generateTotpSecret();
    const fixedTime = 1_700_000_000_000;
    const code = computeTotpCode(secret, fixedTime);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, fixedTime)).toBe(true);
    expect(verifyTotpCode(secret, '000000' === code ? '111111' : '000000', fixedTime)).toBe(false);
  });

  it('computes SHA-256 digests and tamper-evident audit hash chains', () => {
    const digest = sha256Hex('safeexam-evidence');
    expect(digest).toHaveLength(64);
    expect(safeEqualHex(digest, digest.toUpperCase())).toBe(true);

    const t1 = new Date('2026-12-19T08:00:00.000Z');
    const t2 = new Date('2026-12-19T08:01:00.000Z');
    const h1 = computeAuditHash(
      {
        sequenceNumber: 1,
        actorId: 1,
        actorRole: 'ADMIN',
        action: 'AUTH_LOGIN',
        resourceType: 'session',
        resourceId: 's1',
        status: 'SUCCESS',
        ipAddress: '127.0.0.1',
        details: { b: 2, a: 1 },
        createdAtIso: t1.toISOString(),
        previousHash: GENESIS_AUDIT_HASH,
      },
      TEST_HMAC_KEY
    );
    const h2 = computeAuditHash(
      {
        sequenceNumber: 2,
        actorId: 1,
        actorRole: 'ADMIN',
        action: 'USER_CREATED',
        resourceType: 'user',
        resourceId: '101',
        status: 'SUCCESS',
        ipAddress: '127.0.0.1',
        details: { role: 'STUDENT' },
        createdAtIso: t2.toISOString(),
        previousHash: h1,
      },
      TEST_HMAC_KEY
    );

    const validEntries = [
      {
        sequenceNumber: 1,
        actorId: 1,
        actorRole: 'ADMIN',
        action: 'AUTH_LOGIN',
        resourceType: 'session',
        resourceId: 's1',
        status: 'SUCCESS' as const,
        ipAddress: '127.0.0.1',
        detailsJson: { a: 1, b: 2 }, // key order difference must remain canonically identical
        createdAt: t1,
        previousHash: GENESIS_AUDIT_HASH,
        currentHash: h1,
      },
      {
        sequenceNumber: 2,
        actorId: 1,
        actorRole: 'ADMIN',
        action: 'USER_CREATED',
        resourceType: 'user',
        resourceId: '101',
        status: 'SUCCESS' as const,
        ipAddress: '127.0.0.1',
        detailsJson: { role: 'STUDENT' },
        createdAt: t2,
        previousHash: h1,
        currentHash: h2,
      },
    ];

    expect(verifyAuditChain(validEntries, TEST_HMAC_KEY).valid).toBe(true);

    const tamperedEntries = [
      { ...validEntries[0], detailsJson: { a: 999, b: 2 } },
      validEntries[1],
    ];
    const check = verifyAuditChain(tamperedEntries, TEST_HMAC_KEY);
    expect(check.valid).toBe(false);
    expect(check.brokenSequenceNumber).toBe(1);
  });

  it('enforces CSRF tokens, RBAC roles, permissions and resource ownership', async () => {
    const csrfToken = generateCsrfToken();
    const app = express();
    app.use((req, _res, next) => {
      req.auth = {
        sessionId: generateOpaqueToken(8),
        csrfTokenHash: hashOpaqueToken(csrfToken),
        mfaVerified: true,
        user: studentUser,
      };
      next();
    });

    app.post('/mutate', requireCsrf, (_req, res) => res.json({ ok: true }));
    app.get('/faculty-only', requireRole('FACULTY', 'ADMIN'), (_req, res) => res.json({ ok: true }));
    app.get('/evidence', requirePermission('evidence:read'), (_req, res) => res.json({ ok: true }));
    app.use(errorHandler);

    expect((await request(app).post('/mutate')).status).toBe(403);
    expect((await request(app).post('/mutate').set('X-CSRF-Token', 'wrong')).status).toBe(403);
    expect((await request(app).post('/mutate').set('X-CSRF-Token', csrfToken)).status).toBe(200);
    expect((await request(app).get('/faculty-only')).status).toBe(403);
    expect((await request(app).get('/evidence')).status).toBe(403);

    expect(() => assertStudentOwnsRecord(studentUser, 101)).not.toThrow();
    expect(() => assertStudentOwnsRecord(studentUser, 999)).toThrow();
    expect(() => assertFacultyAssigned(facultyUser, [201])).not.toThrow();
    expect(() => assertFacultyAssigned(facultyUser, [999])).toThrow();
  });
});
