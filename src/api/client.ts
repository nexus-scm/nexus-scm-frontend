import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiError, ApiResponse, AuthResponse } from '../types/api';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  'https://ais-pre-a2yswxgnl7yc5qisif4bak-994709691291.asia-northeast1.run.app/api/v1'
).replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const ACCESS_TOKEN_KEY = 'nexus_access_token';
const REFRESH_TOKEN_KEY = 'nexus_refresh_token';
const SA_BACKUP_TOKENS_KEY = 'nexus_sa_backup_tokens';

export interface StoredTokenPair {
  accessToken: string;
  refreshToken: string;
}

export const tokenStorage = {
  getAccessToken: () =>
    localStorage.getItem(ACCESS_TOKEN_KEY) || sessionStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () =>
    localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (access: string, refresh: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, access);
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  },
  saveSuperAdminBackup: (tokens: StoredTokenPair) => {
    localStorage.setItem(SA_BACKUP_TOKENS_KEY, JSON.stringify(tokens));
  },
  getSuperAdminBackup: (): StoredTokenPair | null => {
    try {
      const raw = localStorage.getItem(SA_BACKUP_TOKENS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<StoredTokenPair>;
      if (parsed.accessToken && parsed.refreshToken) {
        return { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken };
      }
      return null;
    } catch {
      return null;
    }
  },
  clearSuperAdminBackup: () => {
    localStorage.removeItem(SA_BACKUP_TOKENS_KEY);
  },
  clearAll: () => {
    tokenStorage.clear();
    tokenStorage.clearSuperAdminBackup();
  },
};

export interface AuthForcedLogoutDetail {
  code?: string;
  message: string;
}

const AUTH_FORCED_LOGOUT_EVENT = 'nexus:auth-forced-logout';

export function onAuthForcedLogout(handler: (detail: AuthForcedLogoutDetail) => void): () => void {
  const listener = (event: Event) => {
    const custom = event as CustomEvent<AuthForcedLogoutDetail>;
    handler(custom.detail);
  };
  window.addEventListener(AUTH_FORCED_LOGOUT_EVENT, listener);
  return () => window.removeEventListener(AUTH_FORCED_LOGOUT_EVENT, listener);
}

function triggerForcedLogout(detail: AuthForcedLogoutDetail) {
  tokenStorage.clearAll();
  window.dispatchEvent(new CustomEvent<AuthForcedLogoutDetail>(AUTH_FORCED_LOGOUT_EVENT, { detail }));
  if (window.location.pathname !== '/login') {
    window.location.assign('/login');
  }
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function requiresIdempotencyKey(method?: string, url?: string): boolean {
  if ((method || '').toUpperCase() !== 'POST' || !url) return false;
  const cleanPath = url.split('?')[0];
  return (
    cleanPath === '/orders' ||
    cleanPath === '/inventory/transfer' ||
    cleanPath === '/logistics/shipments' ||
    /^\/wms\/rf\/sessions\/[^/]+\/seal-ship$/.test(cleanPath)
  );
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (requiresIdempotencyKey(config.method, config.url) && config.headers && !config.headers['Idempotency-Key']) {
    config.headers['Idempotency-Key'] = createIdempotencyKey();
  }
  return config;
});

let isRefreshing = false;
let pendingQueue: Array<(token: string | null) => void> = [];

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;
    const errCode = error.response?.data?.error?.code;

    if (status === 403 && errCode === 'TENANT_SUSPENDED') {
      triggerForcedLogout({
        code: 'TENANT_SUSPENDED',
        message: error.response?.data?.error?.message || 'Tenant workspace is suspended.',
      });
      return Promise.reject(error);
    }

    const url = original?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/refresh');

    if (status === 401 && original && !original._retry && !isAuthEndpoint) {
      const refreshToken = tokenStorage.getRefreshToken();
      if (!refreshToken) {
        triggerForcedLogout({
          code: errCode || 'TOKEN_EXPIRED',
          message: 'Session expired. Please sign in again.',
        });
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push((newToken) => {
            if (!newToken) return reject(error);
            if (original.headers) original.headers.Authorization = `Bearer ${newToken}`;
            resolve(apiClient(original));
          });
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post<ApiResponse<AuthResponse>>(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });
        const { accessToken, refreshToken: nextRefresh } = res.data.data;
        tokenStorage.setTokens(accessToken, nextRefresh);
        pendingQueue.forEach((cb) => cb(accessToken));
        pendingQueue = [];
        if (original.headers) original.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(original);
      } catch (refreshErr) {
        pendingQueue.forEach((cb) => cb(null));
        pendingQueue = [];
        const refreshAxiosErr = refreshErr as AxiosError<ApiResponse<unknown>>;
        const refreshCode = refreshAxiosErr.response?.data?.error?.code;
        const refreshMsg =
          refreshAxiosErr.response?.data?.error?.message ||
          (refreshCode === 'REFRESH_TOKEN_REUSE_DETECTED'
            ? 'Security alert: refresh token reuse detected. Please sign in again.'
            : 'Session expired. Please sign in again.');
        triggerForcedLogout({ code: refreshCode, message: refreshMsg });
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export interface ParsedApiError {
  code?: string;
  message: string;
  details?: string[];
  fieldErrors?: Record<string, string>;
  traceId?: string;
  status?: number;
}

export function extractApiErrorInfo(err: unknown): ParsedApiError {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as ApiResponse<unknown> | undefined;
    const apiErr: ApiError | null | undefined = data?.error;
    if (apiErr) {
      const detailText = apiErr.details?.length ? ` (${apiErr.details.join(', ')})` : '';
      return {
        code: apiErr.code,
        message: `${apiErr.message}${detailText}`,
        details: apiErr.details,
        fieldErrors: apiErr.fieldErrors,
        traceId: apiErr.traceId,
        status: err.response?.status,
      };
    }
    if (data?.message) {
      return { message: data.message, status: err.response?.status };
    }
    return { message: err.message || 'Network request failed', status: err.response?.status };
  }
  return { message: err instanceof Error ? err.message : 'An unexpected error occurred' };
}

export function extractApiError(err: unknown): string {
  const info = extractApiErrorInfo(err);
  return info.code ? `[${info.code}] ${info.message}` : info.message;
}

export async function downloadAuthenticatedCsv(
  path: string,
  fallbackFilename: string,
  params?: Record<string, unknown>
): Promise<void> {
  const res = await apiClient.get<Blob>(path, {
    params,
    responseType: 'blob',
    headers: { Accept: 'text/csv, application/octet-stream' },
  });
  const disposition = res.headers['content-disposition'] as string | undefined;
  const match = disposition?.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;
  const blobUrl = URL.createObjectURL(res.data);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(blobUrl);
}
