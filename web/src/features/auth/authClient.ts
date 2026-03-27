import type { AuthResponse, LoginRequest, RegisterRequest, SessionStatus } from '@ship/shared';

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
} as const;

export interface ApiErrorPayload {
  error: string;
}

export interface AuthClientOptions {
  baseUrl?: string;
}

export interface LogoutResult {
  ok: boolean;
}

export class AuthClientError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthClientError';
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readErrorMessage(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) {
    return fallback;
  }

  const error = payload.error;
  return typeof error === 'string' && error.trim().length > 0 ? error : fallback;
}

function resolveBaseUrl(baseUrl?: string): string {
  if (baseUrl !== undefined) {
    return baseUrl;
  }

  if (typeof window === 'undefined') {
    return 'http://localhost:3000';
  }

  return window.location.origin;
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text.trim().length === 0) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AuthClientError('Server returned invalid JSON.', response.status);
  }
}

async function requestJson<TResponse>(input: string, init: RequestInit): Promise<TResponse> {
  const response = await fetch(input, init);
  const payload = await parseJsonResponse(response);

  if (!response.ok) {
    throw new AuthClientError(readErrorMessage(payload, 'Request failed.'), response.status);
  }

  return payload as TResponse;
}

export class AuthClient {
  readonly baseUrl: string;

  constructor(options: AuthClientOptions = {}) {
    this.baseUrl = resolveBaseUrl(options.baseUrl);
  }

  async register(request: RegisterRequest): Promise<AuthResponse> {
    return requestJson<AuthResponse>(`${this.baseUrl}/auth/register`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(request),
    });
  }

  async login(request: LoginRequest): Promise<AuthResponse> {
    return requestJson<AuthResponse>(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(request),
    });
  }

  async refreshSession(sessionToken: string): Promise<AuthResponse> {
    return requestJson<AuthResponse>(`${this.baseUrl}/auth/session/refresh`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ sessionToken }),
    });
  }

  async getSessionStatus(sessionToken: string): Promise<SessionStatus> {
    return requestJson<SessionStatus>(`${this.baseUrl}/auth/session`, {
      method: 'GET',
      headers: {
        authorization: `Bearer ${sessionToken}`,
      },
    });
  }

  async logout(sessionToken: string): Promise<LogoutResult> {
    return requestJson<LogoutResult>(`${this.baseUrl}/auth/logout`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${sessionToken}`,
      },
    });
  }
}

export const authClient = new AuthClient();
