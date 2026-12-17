import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const environmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    DATABASE_URL: z.string().url(),
    CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
    SESSION_SECRET: z.string().min(32),
    SESSION_COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('lax'),
    SESSION_COOKIE_SECURE: z
      .enum(['true', 'false'])
      .optional(),
    BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(14).default(12),
    SUPABASE_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().url().optional(),
    ),
    SUPABASE_SERVICE_ROLE_KEY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(1).optional(),
    ),
    SUPABASE_STORAGE_BUCKET: z
      .string()
      .regex(/^[a-z0-9][a-z0-9_-]*$/)
      .default('memorykeeper-screenshots'),
  })
  .superRefine((env, context) => {
    if (env.SESSION_SECRET.toLowerCase().includes('generate-a-random-secret')) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SESSION_SECRET'],
        message: 'Replace the example session secret with a random value.',
      });
    }

    const secure =
      env.SESSION_COOKIE_SECURE === undefined
        ? env.NODE_ENV === 'production'
        : env.SESSION_COOKIE_SECURE === 'true';
    if (env.SESSION_COOKIE_SAME_SITE === 'none' && !secure) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SESSION_COOKIE_SECURE'],
        message: 'SameSite=None requires secure cookies.',
      });
    }

    if (Boolean(env.SUPABASE_URL) !== Boolean(env.SUPABASE_SERVICE_ROLE_KEY)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SUPABASE_SERVICE_ROLE_KEY'],
        message: 'Configure both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or neither.',
      });
    }
  });

const parsedEnvironment = environmentSchema.safeParse(process.env);
if (!parsedEnvironment.success) {
  const issues = parsedEnvironment.error.issues
    .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid server configuration:\n${issues}`);
}

const environment = parsedEnvironment.data;

export const config = {
  nodeEnv: environment.NODE_ENV,
  port: environment.PORT,
  databaseUrl: environment.DATABASE_URL,
  corsOrigins: environment.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  sessionSecret: environment.SESSION_SECRET,
  sessionCookieSameSite: environment.SESSION_COOKIE_SAME_SITE,
  sessionCookieSecure:
    environment.SESSION_COOKIE_SECURE === undefined
      ? environment.NODE_ENV === 'production'
      : environment.SESSION_COOKIE_SECURE === 'true',
  bcryptRounds: environment.BCRYPT_ROUNDS,
  supabaseUrl: environment.SUPABASE_URL,
  supabaseServiceRoleKey: environment.SUPABASE_SERVICE_ROLE_KEY,
  supabaseStorageBucket: environment.SUPABASE_STORAGE_BUCKET,
} as const;
