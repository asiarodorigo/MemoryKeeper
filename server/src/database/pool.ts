import { config } from '../config/env.js';
import { createPool, getSupabaseSslOptions } from './poolFactory.js';
import { getSupabaseSessionPoolerConnectionString } from './supabaseDatabaseUrl.js';

const databaseUrl = new URL(config.databaseUrl);
const requiresVerifiedSupabaseTls =
  config.nodeEnv === 'production' ||
  databaseUrl.hostname.endsWith('.pooler.supabase.com');
const connectionString = requiresVerifiedSupabaseTls
  ? getSupabaseSessionPoolerConnectionString(config.databaseUrl, 'DATABASE_URL')
  : config.databaseUrl;
const ssl = requiresVerifiedSupabaseTls ? getSupabaseSslOptions() : undefined;

export const pool = createPool(connectionString, ssl);

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error', error);
});
