import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';

const MIGRATIONS_DIRECTORY = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../migrations',
);
const MIGRATION_LOCK_ID = '731904281';
const MIGRATION_FILE_PATTERN = /^(\d{3,})_([a-z0-9_-]+)\.sql$/;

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

async function runMigrations(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1::bigint)', [MIGRATION_LOCK_ID]);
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

    for (const migration of await loadMigrationFiles()) {
      const sql = await readFile(migration.path, 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const previousChecksum = applied.get(migration.version);

      if (previousChecksum) {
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
      await client.query('SELECT pg_advisory_unlock($1::bigint)', [
        MIGRATION_LOCK_ID,
      ]);
    } finally {
      client.release();
    }
  }
}

runMigrations()
  .catch((error: unknown) => {
    console.error('Database migrations failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
