import { describe, expect, it } from 'vitest';
import { getSupabaseSessionPoolerConnectionString } from './supabaseDatabaseUrl.js';

const validSessionPoolerUrl =
  'postgresql://postgres.abcdefghijklmnopqrst:test%40password@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require';

describe('Supabase Session Pooler database URL', () => {
  it('accepts a Session Pooler URL and removes URI SSL overrides', () => {
    const connectionString = getSupabaseSessionPoolerConnectionString(
      validSessionPoolerUrl,
    );
    const url = new URL(connectionString);

    expect(url.hostname).toBe('aws-0-eu-central-1.pooler.supabase.com');
    expect(url.port).toBe('5432');
    expect(url.pathname).toBe('/postgres');
    expect(url.search).toBe('');
    expect(decodeURIComponent(url.password)).toBe('test@password');
  });

  it('accepts a production DATABASE_URL with the same strict target checks', () => {
    const connectionString = getSupabaseSessionPoolerConnectionString(
      validSessionPoolerUrl,
      'DATABASE_URL',
    );

    expect(new URL(connectionString).search).toBe('');
  });

  it.each([
    ['local host', 'postgresql://postgres.abcdefghijklmnopqrst:pass@localhost:5432/postgres'],
    [
      'transaction pooler port',
      'postgresql://postgres.abcdefghijklmnopqrst:pass@aws-0-eu-central-1.pooler.supabase.com:6543/postgres',
    ],
    [
      'wrong database',
      'postgresql://postgres.abcdefghijklmnopqrst:pass@aws-0-eu-central-1.pooler.supabase.com:5432/memorykeeper',
    ],
    [
      'wrong user format',
      'postgresql://postgres:pass@aws-0-eu-central-1.pooler.supabase.com:5432/postgres',
    ],
    [
      'unverified SSL mode',
      'postgresql://postgres.abcdefghijklmnopqrst:pass@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=no-verify',
    ],
    [
      'host override',
      'postgresql://postgres.abcdefghijklmnopqrst:pass@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?host=localhost',
    ],
  ])('rejects %s', (_case, connectionString) => {
    expect(() =>
      getSupabaseSessionPoolerConnectionString(connectionString),
    ).toThrow();
  });
});
