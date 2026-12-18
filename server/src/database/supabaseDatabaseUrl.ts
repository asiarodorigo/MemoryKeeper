const SUPABASE_POOLER_SUFFIX = '.pooler.supabase.com';
const SUPABASE_SESSION_POOLER_PORT = '5432';
const SUPABASE_PROJECT_USER_PATTERN = /^postgres\.[a-z0-9]{20}$/;

export function getSupabaseSessionPoolerConnectionString(
  connectionString: string,
  settingName = 'SUPABASE_DATABASE_URL',
): string {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error(`${settingName} must be a valid PostgreSQL URI.`);
  }

  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error(`${settingName} must use PostgreSQL.`);
  }
  if (!url.hostname.endsWith(SUPABASE_POOLER_SUFFIX)) {
    throw new Error(`${settingName} must use a Supabase Session Pooler host.`);
  }
  if (url.port !== SUPABASE_SESSION_POOLER_PORT) {
    throw new Error(`${settingName} must use Session Pooler port 5432.`);
  }
  if (url.pathname !== '/postgres') {
    throw new Error(`${settingName} must target the postgres database.`);
  }

  let username: string;
  let password: string;
  try {
    username = decodeURIComponent(url.username);
    password = decodeURIComponent(url.password);
  } catch {
    throw new Error(`${settingName} contains invalid URL encoding.`);
  }

  if (!SUPABASE_PROJECT_USER_PATTERN.test(username)) {
    throw new Error('Supabase Session Pooler user must be postgres.<project-ref>.');
  }
  if (!password) {
    throw new Error(`${settingName} must include a database password.`);
  }
  if (url.hash) {
    throw new Error(`${settingName} must not contain a fragment.`);
  }

  const queryKeys = [...url.searchParams.keys()];
  if (queryKeys.some((key) => key.toLowerCase() !== 'sslmode')) {
    throw new Error(`${settingName} contains unsupported query parameters.`);
  }
  const sslModes = url.searchParams.getAll('sslmode');
  if (
    sslModes.length > 1 ||
    sslModes.some((mode) => !['require', 'verify-full'].includes(mode.toLowerCase()))
  ) {
    throw new Error(`${settingName} must not override verified TLS.`);
  }

  url.search = '';
  return url.toString();
}
