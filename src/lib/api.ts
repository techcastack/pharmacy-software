import axios, { AxiosError } from 'axios';

const TOKEN_KEY = 'medstack_spa_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      clearAuthToken();
    }
    return Promise.reject(error);
  },
);

interface LaravelErrorBody {
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
}

export function assetUrl(path?: string | null): string | null {
  if (!path) return null;
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:') ||
    path.startsWith('/')
  ) {
    return path;
  }
  const apiBase = import.meta.env.VITE_API_BASE_URL || '';
  const origin = apiBase.replace(/\/api\/?$/, '');
  return origin ? `${origin}/${path}` : `/${path}`;
}

export function extractApiError(error: unknown, fallback = 'Something went wrong.'): string {
  if (!axios.isAxiosError<LaravelErrorBody>(error)) {
    return error instanceof Error ? error.message : fallback;
  }

  const data = error.response?.data;
  if (data?.errors) {
    const firstFieldErrors = Object.values(data.errors)[0];
    if (firstFieldErrors && firstFieldErrors.length > 0) {
      return firstFieldErrors[0];
    }
  }

  return data?.message || data?.error || error.message || fallback;
}
