import { X509Certificate } from 'node:crypto';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import type { ConnectionOptions } from 'node:tls';
import { config } from '../config/env.js';

const { Pool } = pg;

function loadSupabaseCaCertificate(): string | undefined {
  let certificate = config.supabaseDatabaseCaCert?.trim();
  if (!certificate && config.supabaseDatabaseCaCertPath) {
    try {
      certificate = readFileSync(config.supabaseDatabaseCaCertPath, 'utf8').trim();
    } catch {
      throw new Error('Unable to read the configured Supabase CA certificate.');
    }
  }

  if (!certificate) {
    if (config.nodeEnv === 'production') {
      throw new Error('SUPABASE_DATABASE_CA_CERT is required in production.');
    }
    return undefined;
  }

  let parsedCertificate: X509Certificate;
  try {
    parsedCertificate = new X509Certificate(certificate);
  } catch {
    throw new Error('The configured Supabase CA certificate is not valid PEM.');
  }
  if (
    !parsedCertificate.ca ||
    Date.parse(parsedCertificate.validFrom) > Date.now() ||
    Date.parse(parsedCertificate.validTo) < Date.now()
  ) {
    throw new Error('The configured Supabase CA certificate is invalid or expired.');
  }
  return certificate;
}

export function getSupabaseSslOptions(): ConnectionOptions {
  const ca = loadSupabaseCaCertificate();
  return {
    rejectUnauthorized: true,
    ...(ca ? { ca } : {}),
  };
}

export function createPool(
  connectionString: string,
  ssl?: ConnectionOptions,
) {
  return new Pool({
    connectionString,
    ssl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}
