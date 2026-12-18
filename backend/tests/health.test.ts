import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import { getDatabaseHealth } from '../src/controllers/health.controller.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { validateRequest } from '../src/middleware/validate.js';

describe('SafeExam backend foundation', () => {
  it('returns healthy status and security headers on GET /api/health', async () => {
    const app = createApp({ corsOrigin: 'http://localhost:5173' });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('safeexam-backend');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns standardized 404 JSON without leaking stack traces', async () => {
    const app = createApp({ corsOrigin: 'http://localhost:5173' });

    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.stack).toBeUndefined();
  });

  it('validates environment variables and rejects placeholder or weak secrets', () => {
    const validEnv = {
      NODE_ENV: 'test',
      PORT: '4000',
      CORS_ORIGIN: 'http://localhost:5173',
      DATABASE_URL: 'mysql://safeexam_app:localpass@localhost:3306/safeexam_dev',
      SHADOW_DATABASE_URL: 'mysql://safeexam_app:localpass@localhost:3306/safeexam_shadow',
      SESSION_SECRET: 'a'.repeat(64),
      ENCRYPTION_KEY: 'b'.repeat(64),
      AUDIT_HMAC_KEY: 'c'.repeat(64),
    };

    const parsed = parseEnv(validEnv);
    expect(parsed.PORT).toBe(4000);
    expect(parsed.MAX_SCREENSHOT_BYTES).toBe(2097152);

    expect(() =>
      parseEnv({
        ...validEnv,
        DATABASE_URL: 'mysql://safeexam_app:REPLACE_WITH_SAFEEXAM_APP_PASSWORD@localhost:3306/safeexam_dev',
      })
    ).toThrow(/placeholder/i);

    expect(() =>
      parseEnv({
        ...validEnv,
        ENCRYPTION_KEY: 'not-a-valid-hex-key',
      })
    ).toThrow(/64-character hex/i);
  });

  it('rejects invalid payloads cleanly via validateRequest middleware', async () => {
    const testApp = express();
    testApp.use(express.json());
    testApp.post(
      '/echo',
      validateRequest({
        body: z.object({
          title: z.string().min(3),
          durationMinutes: z.number().int().positive(),
        }),
      }),
      (_req, res) => {
        res.status(200).json({ ok: true, validated: res.locals.validated.body });
      }
    );
    testApp.use(errorHandler);

    const badRes = await request(testApp).post('/echo').send({ title: 'A', durationMinutes: -5 });
    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);
    expect(badRes.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(badRes.body.error.details)).toBe(true);

    const okRes = await request(testApp)
      .post('/echo')
      .send({ title: 'Cybersecurity Quiz', durationMinutes: 45 });
    expect(okRes.status).toBe(200);
    expect(okRes.body.validated.title).toBe('Cybersecurity Quiz');
  });

  it('reports database readiness and safe 503 failure without leaking connection strings', async () => {
    const testApp = express();
    testApp.get('/db-ok', (req, res, next) => {
      void getDatabaseHealth(req, res, vi.fn().mockResolvedValue(true)).catch(next);
    });
    testApp.get('/db-fail', (req, res, next) => {
      void getDatabaseHealth(req, res, vi.fn().mockResolvedValue(false)).catch(next);
    });
    testApp.use(errorHandler);

    const okRes = await request(testApp).get('/db-ok');
    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);
    expect(okRes.body.data.database).toBe('connected');

    const failRes = await request(testApp).get('/db-fail');
    expect(failRes.status).toBe(503);
    expect(failRes.body.success).toBe(false);
    expect(failRes.body.error.code).toBe('DATABASE_UNAVAILABLE');
    expect(JSON.stringify(failRes.body)).not.toContain('mysql://');
  });
});
