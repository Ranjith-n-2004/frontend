import { ApiErrorKind } from '../types/fleet';

export interface ApiResult<T> {
  ok: boolean;
  data: T | null;
  status: number;
  error: string | null;
  errorKind: ApiErrorKind | null;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  timeoutMs?: number;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

const STORAGE_URL_KEY = 'gfms_api_base_url';
const STORAGE_TOKEN_KEY = 'gfms_auth_token';
const STORAGE_TIMEOUT_KEY = 'gfms_api_timeout_ms';

const DEFAULT_TIMEOUT_MS = 10000;

function getEnvBaseUrl(): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return (env?.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

class ApiClient {
  private baseUrl: string;
  private authToken: string | null;
  private timeoutMs: number;

  constructor() {
    this.baseUrl = this.readStoredBaseUrl();
    this.authToken = this.readStoredToken();
    this.timeoutMs = this.readStoredTimeout();
  }

  private readStoredBaseUrl(): string {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(STORAGE_URL_KEY);
      if (saved !== null) {
        return saved.trim().replace(/\/+$/, '');
      }
    }
    return getEnvBaseUrl();
  }

  private readStoredToken(): string | null {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(STORAGE_TOKEN_KEY) || window.sessionStorage.getItem(STORAGE_TOKEN_KEY);
    }
    return null;
  }

  private readStoredTimeout(): number {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(STORAGE_TIMEOUT_KEY);
      const parsed = raw ? Number(raw) : NaN;
      if (!Number.isNaN(parsed) && parsed >= 1000 && parsed <= 120000) {
        return parsed;
      }
    }
    return DEFAULT_TIMEOUT_MS;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(url: string): void {
    const normalized = url.trim().replace(/\/+$/, '');
    this.baseUrl = normalized;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_URL_KEY, normalized);
    }
  }

  public getTimeoutMs(): number {
    return this.timeoutMs;
  }

  public setTimeoutMs(ms: number): void {
    const clamped = Math.max(1000, Math.min(120000, Math.round(ms)));
    this.timeoutMs = clamped;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_TIMEOUT_KEY, String(clamped));
    }
  }

  public getAuthToken(): string | null {
    return this.authToken;
  }

  public setAuthToken(token: string | null, remember = false): void {
    this.authToken = token;
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_TOKEN_KEY);
      window.sessionStorage.removeItem(STORAGE_TOKEN_KEY);
      if (token) {
        if (remember) {
          window.localStorage.setItem(STORAGE_TOKEN_KEY, token);
        } else {
          window.sessionStorage.setItem(STORAGE_TOKEN_KEY, token);
        }
      }
    }
  }

  public isConfigured(): boolean {
    return this.baseUrl.length > 0;
  }

  public async request<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<ApiResult<T>> {
    if (!this.baseUrl) {
      return {
        ok: false,
        data: null,
        status: 0,
        error: 'No Django REST API base URL configured. Configure the backend endpoint in Settings when available.',
        errorKind: 'not_configured',
      };
    }

    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${this.baseUrl}${cleanEndpoint}`;
    const timeout = options.timeoutMs ?? this.timeoutMs;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    if (options.signal) {
      options.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(this.authToken ? { Authorization: `Bearer ${this.authToken}` } : {}),
      ...(options.headers || {}),
    };

    try {
      const response = await fetch(url, {
        method: options.method || 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          data: null,
          status: response.status,
          error: 'Authentication required or session expired. Please sign in again.',
          errorKind: 'unauthorized',
        };
      }

      if (response.status === 204) {
        return {
          ok: true,
          data: null,
          status: 204,
          error: null,
          errorKind: null,
        };
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return {
          ok: false,
          data: null,
          status: response.status,
          error: `Expected JSON response from backend API, received "${contentType || 'unknown'}".`,
          errorKind: 'invalid_response',
        };
      }

      let parsed: unknown;
      try {
        parsed = await response.json();
      } catch {
        return {
          ok: false,
          data: null,
          status: response.status,
          error: 'Malformed JSON payload returned by backend API.',
          errorKind: 'invalid_response',
        };
      }

      if (!response.ok) {
        const message = extractErrorMessage(parsed) || `Backend request failed with HTTP ${response.status}.`;
        return {
          ok: false,
          data: null,
          status: response.status,
          error: message,
          errorKind: response.status >= 500 ? 'server' : 'validation',
        };
      }

      return {
        ok: true,
        data: parsed as T,
        status: response.status,
        error: null,
        errorKind: null,
      };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          ok: false,
          data: null,
          status: 0,
          error: `Request timed out after ${timeout} ms while contacting the backend API.`,
          errorKind: 'timeout',
        };
      }
      return {
        ok: false,
        data: null,
        status: 0,
        error: 'Unable to reach backend API server. Verify network connectivity and server availability.',
        errorKind: 'network',
      };
    }
  }
}

function extractErrorMessage(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  if (typeof record.message === 'string') return record.message;
  if (typeof record.error === 'string') return record.error;
  const firstKey = Object.keys(record)[0];
  if (firstKey && Array.isArray(record[firstKey]) && typeof record[firstKey][0] === 'string') {
    return `${firstKey}: ${record[firstKey][0]}`;
  }
  return null;
}

export const apiClient = new ApiClient();
export { ApiClient };
