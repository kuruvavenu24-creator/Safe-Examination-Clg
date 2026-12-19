import { api, setCsrfToken } from '@/services/api';
import type { AuthSessionResponse, AuthUser } from '@/types/auth';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function loginRequest(email: string, password: string): Promise<AuthSessionResponse> {
  const { data } = await api.post<ApiEnvelope<AuthSessionResponse>>('/auth/login', {
    email,
    password,
  });
  setCsrfToken(data.data.csrfToken);
  return data.data;
}

export async function fetchCurrentSession(): Promise<AuthSessionResponse> {
  const { data } = await api.get<ApiEnvelope<AuthSessionResponse>>('/auth/me');
  setCsrfToken(data.data.csrfToken);
  return data.data;
}

export async function registerRequest(payload: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{ user: Pick<AuthUser, 'id' | 'fullName' | 'email'> }> {
  const { data } = await api.post<ApiEnvelope<{ user: Pick<AuthUser, 'id' | 'fullName' | 'email'> }>>(
    '/auth/register',
    payload
  );
  return data.data;
}

export async function logoutRequest(): Promise<void> {
  await api.post('/auth/logout');
  setCsrfToken(null);
}

export async function forgotPasswordRequest(
  email: string
): Promise<{ message: string; devResetToken?: string }> {
  const { data } = await api.post<ApiEnvelope<{ message: string; devResetToken?: string }>>(
    '/auth/forgot-password',
    { email }
  );
  return data.data;
}

export async function resetPasswordRequest(token: string, newPassword: string): Promise<void> {
  await api.post('/auth/reset-password', { token, newPassword });
}

export async function verifyMfaRequest(code: string): Promise<void> {
  await api.post('/auth/mfa/verify', { code });
}
