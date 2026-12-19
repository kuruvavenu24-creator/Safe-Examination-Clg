import axios, { AxiosError } from 'axios';
import { clientEnv } from '@/config/env';

let csrfTokenMemory: string | null = null;

export function setCsrfToken(token: string | null) {
  csrfTokenMemory = token;
}

export function getCsrfToken(): string | null {
  return csrfTokenMemory;
}

export const api = axios.create({
  baseURL: clientEnv.apiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toUpperCase();
  if (csrfTokenMemory && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    config.headers.set('X-CSRF-Token', csrfTokenMemory);
  }
  return config;
});

export interface ApiClientError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

export function extractApiError(error: unknown): ApiClientError {
  if (error instanceof AxiosError) {
    const status = error.response?.status ?? 0;
    const body = error.response?.data as
      | { error?: { code?: string; message?: string; details?: unknown } }
      | undefined;

    if (body?.error?.message) {
      return {
        status,
        code: body.error.code ?? 'API_ERROR',
        message: body.error.message,
        details: body.error.details,
      };
    }

    if (status === 0) {
      return {
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the SafeExam server. Check your connection and try again.',
      };
    }

    return {
      status,
      code: 'HTTP_ERROR',
      message: error.message || 'Request failed.',
    };
  }

  return {
    status: 0,
    code: 'UNKNOWN_ERROR',
    message: error instanceof Error ? error.message : 'An unexpected error occurred.',
  };
}
