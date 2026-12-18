import { z } from 'zod';

const placeholderGuard = (fieldName: string) =>
  z.string().refine((val) => !val.includes('REPLACE_WITH_'), {
    message: `${fieldName} still contains a template placeholder value`,
  });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: placeholderGuard('DATABASE_URL').refine((val) => val.startsWith('mysql://'), {
    message: 'DATABASE_URL must be a valid mysql:// connection string',
  }),
  SHADOW_DATABASE_URL: placeholderGuard('SHADOW_DATABASE_URL')
    .refine((val) => val.startsWith('mysql://'), {
      message: 'SHADOW_DATABASE_URL must be a valid mysql:// connection string',
    })
    .optional(),
  SESSION_SECRET: placeholderGuard('SESSION_SECRET').refine((val) => val.length >= 32, {
    message: 'SESSION_SECRET must be at least 32 characters long',
  }),
  ENCRYPTION_KEY: placeholderGuard('ENCRYPTION_KEY').refine(
    (val) => /^[0-9a-fA-F]{64}$/.test(val),
    {
      message: 'ENCRYPTION_KEY must be a 64-character hex string (32 bytes for AES-256-GCM)',
    }
  ),
  AUDIT_HMAC_KEY: placeholderGuard('AUDIT_HMAC_KEY').refine((val) => val.length >= 32, {
    message: 'AUDIT_HMAC_KEY must be at least 32 characters long',
  }),
  SESSION_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(120),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  STORAGE_ROOT: z.string().min(1).default('../storage'),
  MAX_SCREENSHOT_BYTES: z.coerce.number().int().min(10240).max(10485760).default(2097152),
  MAX_SCREENSHOTS_PER_SESSION: z.coerce.number().int().min(1).max(5000).default(360),
  DEFAULT_EVIDENCE_RETENTION_DAYS: z.coerce.number().int().min(1).max(3650).default(30),
});

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid backend environment configuration: ${issues}`);
  }
  return result.data;
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}
