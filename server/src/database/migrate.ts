import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PoolClient } from 'pg';
import { config } from '../config/env.js';
import { getSupabaseSessionPoolerConnectionString } from './supabaseDatabaseUrl.js';
import { createPool, getSupabaseSslOptions } from './poolFactory.js';

const MIGRATIONS_DIRECTORY = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../migrations',
);
const MIGRATION_LOCK_ID = '731904281';
const MIGRATION_FILE_PATTERN = /^(\d{3,})_([a-z0-9_-]+)\.sql$/;
type MigrationPool = ReturnType<typeof createPool>;

interface MigrationFile {
  version: string;
  name: string;
  path: string;
}

async function loadMigrationFiles(): Promise<MigrationFile[]> {
  const names = await readdir(MIGRATIONS_DIRECTORY);
  const files = names
    .map((name) => {
      const match = MIGRATION_FILE_PATTERN.exec(name);
      if (!match) return undefined;
      return {
        version: match[1],
        name,
        path: path.join(MIGRATIONS_DIRECTORY, name),
      };
    })
    .filter((file): file is MigrationFile => file !== undefined)
    .sort((left, right) => left.version.localeCompare(right.version));

  for (let index = 1; index < files.length; index += 1) {
    if (files[index - 1].version === files[index].version) {
      throw new Error(`Duplicate migration version: ${files[index].version}`);
    }
  }

  return files;
}

async function runMigrations(
  migrationPool: MigrationPool,
  expectedDatabase?: string,
  preflight?: (client: PoolClient) => Promise<void>,
): Promise<void> {
  const client = await migrationPool.connect();
  let lockAcquired = false;
  try {
    if (expectedDatabase) {
      const result = await client.query<{ database_name: string }>(
        'SELECT current_database() AS database_name',
      );
      if (result.rows[0]?.database_name !== expectedDatabase) {
        throw new Error(`Refusing to migrate unexpected database; expected ${expectedDatabase}.`);
      }
    }

    await preflight?.(client);
    await client.query('SELECT pg_advisory_lock($1::bigint)', [MIGRATION_LOCK_ID]);
    lockAcquired = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version text PRIMARY KEY,
        name text NOT NULL,
        checksum text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const appliedResult = await client.query<{
      version: string;
      checksum: string;
    }>('SELECT version, checksum FROM schema_migrations');
    const applied = new Map(
      appliedResult.rows.map((row) => [row.version, row.checksum]),
    );
    const migrations = await loadMigrationFiles();
    const knownVersions = new Set(migrations.map((migration) => migration.version));

    for (const version of applied.keys()) {
      if (!knownVersions.has(version)) {
        throw new Error(`Database contains unknown applied migration version ${version}.`);
      }
    }

    for (const migration of migrations) {
      const sql = await readFile(migration.path, 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const previousChecksum = applied.get(migration.version);

      if (applied.has(migration.version)) {
        if (previousChecksum !== checksum) {
          throw new Error(
            `Applied migration ${migration.name} was changed. Add a new migration instead.`,
          );
        }
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          `INSERT INTO schema_migrations (version, name, checksum)
           VALUES ($1, $2, $3)`,
          [migration.version, migration.name, checksum],
        );
        await client.query('COMMIT');
        console.info(`Applied database migration ${migration.name}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    try {
      if (lockAcquired) {
        await client.query('SELECT pg_advisory_unlock($1::bigint)', [
          MIGRATION_LOCK_ID,
        ]);
      }
    } finally {
      client.release();
    }
  }
}

async function verifySupabaseSchema(client: PoolClient): Promise<void> {
  const result = await client.query<{
    migration_relation_exists: boolean;
    migration_relation_is_table: boolean;
    has_other_relations: boolean;
    has_public_custom_types: boolean;
  }>(`
    SELECT
      EXISTS (
        SELECT 1
        FROM pg_class AS relation
        JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
        WHERE namespace.nspname = 'public'
          AND relation.relname = 'schema_migrations'
      ) AS migration_relation_exists,
      EXISTS (
        SELECT 1
        FROM pg_class AS relation
        JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
        WHERE namespace.nspname = 'public'
          AND relation.relname = 'schema_migrations'
          AND relation.relkind IN ('r', 'p')
      ) AS migration_relation_is_table,
      EXISTS (
        SELECT 1
        FROM pg_class AS relation
        JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
        WHERE namespace.nspname = 'public'
          AND relation.relname <> 'schema_migrations'
          AND relation.relkind IN ('r', 'p', 'v', 'm', 'S', 'f')
      ) AS has_other_relations,
      EXISTS (
        SELECT 1
        FROM pg_type AS type_object
        JOIN pg_namespace AS namespace ON namespace.oid = type_object.typnamespace
        WHERE namespace.nspname = 'public'
          AND type_object.typname <> 'schema_migrations'
          AND type_object.typtype IN ('c', 'd', 'e', 'r', 'm')
      ) AS has_public_custom_types
  `);
  const schema = result.rows[0];

  if (!schema.migration_relation_exists) {
    if (schema.has_other_relations || schema.has_public_custom_types) {
      throw new Error(
        'Supabase public schema is not empty and has no migration history; refusing to migrate.',
      );
    }
    return;
  }

  if (!schema.migration_relation_is_table) {
    throw new Error('Supabase schema_migrations exists but is not a table.');
  }

  const columns = await client.query<{
    column_name: string;
    data_type: string;
  }>(`
    SELECT column_name, data_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'schema_migrations'
  `);
  const columnTypes = new Map(
    columns.rows.map((column) => [column.column_name, column.data_type]),
  );
  const expectedColumnTypes = new Map([
    ['version', 'text'],
    ['name', 'text'],
    ['checksum', 'text'],
    ['applied_at', 'timestamp with time zone'],
  ]);
  for (const [name, type] of expectedColumnTypes) {
    if (columnTypes.get(name) !== type) {
      throw new Error('Supabase schema_migrations has an incompatible structure.');
    }
  }

  const history = await client.query<{ migration_count: number }>(
    'SELECT count(*)::int AS migration_count FROM schema_migrations',
  );
  if (
    history.rows[0].migration_count === 0 &&
    (schema.has_other_relations || schema.has_public_custom_types)
  ) {
    throw new Error(
      'Supabase public schema has objects without migration history; refusing to migrate.',
    );
  }
}

async function main(): Promise<void> {
  const arguments_ = process.argv.slice(2);
  if (
    arguments_.length > 1 ||
    (arguments_.length === 1 &&
      arguments_[0] !== '--test' &&
      arguments_[0] !== '--supabase')
  ) {
    throw new Error('Usage: migrate.ts [--test|--supabase]');
  }

  const isTestMigration = arguments_[0] === '--test';
  const isSupabaseMigration = arguments_[0] === '--supabase';
  let migrationPool: MigrationPool;
  let expectedDatabase: string | undefined;
  let preflight: ((client: PoolClient) => Promise<void>) | undefined;

  if (isTestMigration) {
    const testDatabaseUrl = config.testDatabaseUrl;
    if (!testDatabaseUrl) {
      throw new Error('MEMORYKEEPER_TEST_DATABASE_URL is required for test migrations.');
    }
    const parsedUrl = new URL(testDatabaseUrl);
    if (parsedUrl.pathname !== '/memorykeeper_test') {
      throw new Error('Refusing to migrate a URL that does not target memorykeeper_test.');
    }
    if (!['localhost', '127.0.0.1', '::1'].includes(parsedUrl.hostname)) {
      throw new Error('Refusing to run test migrations against a non-local database.');
    }
    migrationPool = createPool(testDatabaseUrl);
    expectedDatabase = 'memorykeeper_test';
  } else if (isSupabaseMigration) {
    const supabaseDatabaseUrl = config.supabaseDatabaseUrl;
    if (!supabaseDatabaseUrl) {
      throw new Error('SUPABASE_DATABASE_URL is required for Supabase migrations.');
    }
    const connectionString = getSupabaseSessionPoolerConnectionString(
      supabaseDatabaseUrl,
    );
    migrationPool = createPool(connectionString, getSupabaseSslOptions());
    expectedDatabase = 'postgres';
    preflight = verifySupabaseSchema;
  } else {
    migrationPool = (await import('./pool.js')).pool;
  }

  try {
    await runMigrations(migrationPool, expectedDatabase, preflight);
  } finally {
    await migrationPool.end();
  }
}

main().catch((error: unknown) => {
  const isSupabaseMigration = process.argv[2] === '--supabase';
  const errorMessage =
    error instanceof Error ? error.message : 'Unknown migration error.';
  const safeErrorMessage = errorMessage.replace(
    /postgres(?:ql)?:\/\/[^\s"'<>]+/gi,
    '[redacted database URL]',
  );
  if (isSupabaseMigration) {
    console.error(`Supabase database migrations failed: ${safeErrorMessage}`);
  } else {
    console.error('Database migrations failed', error);
  }
  process.exitCode = 1;
});
