import { existsSync, readFileSync } from 'node:fs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const serverEnvironmentPath = fileURLToPath(
  new URL('../../.env', import.meta.url),
);
const rootEnvironmentPath = fileURLToPath(
  new URL('../../../.env', import.meta.url),
);

dotenv.config({ path: serverEnvironmentPath });

if (
  process.argv[2] === '--supabase' &&
  !process.env.SUPABASE_DATABASE_URL?.trim() &&
  existsSync(rootEnvironmentPath)
) {
  const rootEnvironment = dotenv.parse(readFileSync(rootEnvironmentPath));
  const supabaseDatabaseUrl = rootEnvironment.SUPABASE_DATABASE_URL;
  if (supabaseDatabaseUrl?.trim()) {
    process.env.SUPABASE_DATABASE_URL = supabaseDatabaseUrl;
  }
}

const environmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    DATABASE_URL: z.string().url(),
    MEMORYKEEPER_TEST_DATABASE_URL: z.string().url().optional(),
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
    SUPABASE_DATABASE_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().url().optional(),
    ),
    SUPABASE_DATABASE_CA_CERT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(1).optional(),
    ),
    SUPABASE_DATABASE_CA_CERT_PATH: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(1).optional(),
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
    if (env.NODE_ENV === 'production' && !secure) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SESSION_COOKIE_SECURE'],
        message: 'Production sessions require secure cookies.',
      });
    }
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

    if (
      env.SUPABASE_DATABASE_CA_CERT &&
      env.SUPABASE_DATABASE_CA_CERT_PATH
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SUPABASE_DATABASE_CA_CERT'],
        message: 'Configure the Supabase CA certificate inline or by path, not both.',
      });
    }
    if (env.NODE_ENV === 'production' && !env.SUPABASE_DATABASE_CA_CERT) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SUPABASE_DATABASE_CA_CERT'],
        message: 'Production requires the Supabase CA certificate as an inline PEM value.',
      });
    }

    const corsOrigins = env.CORS_ORIGIN.split(',').map((origin) => origin.trim());
    if (
      corsOrigins.some((origin) => !origin) ||
      new Set(corsOrigins).size !== corsOrigins.length
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CORS_ORIGIN'],
        message: 'CORS_ORIGIN must contain unique, non-empty origins.',
      });
    }
    for (const origin of corsOrigins) {
      try {
        const parsedOrigin = new URL(origin);
        if (
          origin === '*' ||
          parsedOrigin.origin !== origin ||
          !['http:', 'https:'].includes(parsedOrigin.protocol)
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['CORS_ORIGIN'],
            message: 'CORS_ORIGIN entries must be exact HTTP(S) origins without paths or wildcards.',
          });
        } else if (
          env.NODE_ENV === 'production' &&
          (parsedOrigin.protocol !== 'https:' ||
            ['localhost', '127.0.0.1', '::1'].includes(parsedOrigin.hostname))
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['CORS_ORIGIN'],
            message: 'Production CORS origins must use HTTPS and cannot be localhost.',
          });
        }
      } catch {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['CORS_ORIGIN'],
          message: 'CORS_ORIGIN entries must be valid HTTP(S) origins.',
        });
      }
    }

    if (env.MEMORYKEEPER_TEST_DATABASE_URL) {
      const testDatabaseUrl = new URL(env.MEMORYKEEPER_TEST_DATABASE_URL);
      if (!['postgres:', 'postgresql:'].includes(testDatabaseUrl.protocol)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MEMORYKEEPER_TEST_DATABASE_URL'],
          message: 'The test database URL must use PostgreSQL.',
        });
      }
      if (testDatabaseUrl.pathname !== '/memorykeeper_test') {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MEMORYKEEPER_TEST_DATABASE_URL'],
          message: 'The test database URL must target memorykeeper_test.',
        });
      }
      if (
        env.NODE_ENV !== 'test' &&
        new URL(env.DATABASE_URL).pathname === testDatabaseUrl.pathname
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MEMORYKEEPER_TEST_DATABASE_URL'],
          message: 'The test database must be separate from the application database.',
        });
      }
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
  testDatabaseUrl: environment.MEMORYKEEPER_TEST_DATABASE_URL,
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
  supabaseDatabaseUrl: environment.SUPABASE_DATABASE_URL,
  supabaseDatabaseCaCert: environment.SUPABASE_DATABASE_CA_CERT,
  supabaseDatabaseCaCertPath: environment.SUPABASE_DATABASE_CA_CERT_PATH,
  supabaseServiceRoleKey: environment.SUPABASE_SERVICE_ROLE_KEY,
  supabaseStorageBucket: environment.SUPABASE_STORAGE_BUCKET,
} as const;
