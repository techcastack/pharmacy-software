import { api } from '@/lib/api';
import type {
  AuthTokenResponse,
  AuthUser,
  BusinessCategory,
  LoginPayload,
  LoginResponse,
  OtpPendingResponse,
  RegisterPayload,
} from '@/types/auth';

export async function fetchBusinessCategories(): Promise<BusinessCategory[]> {
  const { data } = await api.get<{ data: BusinessCategory[] }>('/spa/auth/business-categories');
  return data.data;
}

export async function loginApi(payload: LoginPayload): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/spa/auth/login', payload);
  return data;
}

export async function registerApi(payload: RegisterPayload): Promise<OtpPendingResponse> {
  const { data } = await api.post<OtpPendingResponse>('/spa/auth/register', payload);
  return data;
}

export async function verifyOtpApi(payload: { email: string; otp: string }): Promise<AuthTokenResponse> {
  const { data } = await api.post<AuthTokenResponse>('/spa/auth/otp-verify', payload);
  return data;
}

export async function resendOtpApi(email: string): Promise<{ message: string; otp_expiration: number }> {
  const { data } = await api.post<{ message: string; otp_expiration: number }>('/spa/auth/otp-resend', { email });
  return data;
}

export async function forgotPasswordApi(email: string): Promise<{ message: string }> {
  const { data } = await api.post<{ message: string }>('/spa/auth/forgot-password', { email });
  return data;
}

export async function verifyResetCodeApi(payload: { email: string; code: string }): Promise<{ message: string }> {
  const { data } = await api.post<{ message: string }>('/spa/auth/verify-reset-code', payload);
  return data;
}

export async function resetPasswordApi(payload: {
  email: string;
  code: string;
  password: string;
  password_confirmation: string;
}): Promise<{ message: string }> {
  const { data } = await api.post<{ message: string }>('/spa/auth/reset-password', payload);
  return data;
}

export async function fetchMeApi(): Promise<AuthUser> {
  const { data } = await api.get<{ user: AuthUser }>('/spa/auth/me');
  return data.user;
}

export async function logoutApi(): Promise<void> {
  await api.post('/spa/auth/logout');
}
