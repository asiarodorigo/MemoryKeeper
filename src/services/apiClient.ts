interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api'
).replace(/\/+$/, '');

let csrfToken: string | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch(`${apiBaseUrl}/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  const payload: unknown = await response.json();
  if (!response.ok || !isRecord(payload) || !isRecord(payload.data)) {
    throw new ApiError(
      'Non è stato possibile verificare la richiesta.',
      response.status,
      'CSRF_TOKEN_UNAVAILABLE',
    );
  }
  const token = payload.data.csrfToken;
  if (typeof token !== 'string' || token.length === 0) {
    throw new ApiError(
      'Il server non ha fornito un token di sicurezza valido.',
      response.status,
      'CSRF_TOKEN_INVALID',
    );
  }
  csrfToken = token;
  return token;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
  } = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const headers = new Headers({ Accept: 'application/json' });
  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }

  if (method !== 'GET') {
    headers.set('x-csrf-token', csrfToken ?? (await getCsrfToken()));
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    credentials: 'include',
    headers,
    body,
  });
  if (method === 'POST' && /^\/auth\/(login|register|logout)$/.test(path)) {
    csrfToken = null;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      'Il server ha restituito una risposta non valida.',
      response.status,
      'INVALID_API_RESPONSE',
    );
  }
  if (!response.ok) {
    const error = isRecord(payload) ? (payload as ApiErrorBody).error : undefined;
    throw new ApiError(
      error?.message || 'La richiesta non è riuscita.',
      response.status,
      error?.code || 'API_REQUEST_FAILED',
    );
  }
  if (!isRecord(payload) || !('data' in payload)) {
    throw new ApiError(
      'Il server ha restituito una risposta non valida.',
      response.status,
      'INVALID_API_RESPONSE',
    );
  }
  return payload.data as T;
}

export function clearApiCsrfToken(): void {
  csrfToken = null;
}

export function getApiBaseUrl(): string {
  return apiBaseUrl;
}
