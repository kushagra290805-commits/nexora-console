import { apiClient } from '../api/client';
import type {
  ChangePasswordRequest,
  GenericResponse,
  LoginRequest,
  LoginResponse,
  ResetPasswordRequest,
  SessionResponse,
} from '../types/auth';

export const authService = {
  checkSession: (): Promise<GenericResponse<SessionResponse>> =>
    apiClient.post('/api/v1/auth/session').then((r) => r.data),

  login: (credentials: LoginRequest): Promise<GenericResponse<LoginResponse>> =>
    apiClient.post('/api/v1/auth/login', credentials).then((r) => r.data),

  logout: (): Promise<GenericResponse<Record<string, never>>> =>
    apiClient.post('/api/v1/auth/logout').then((r) => r.data),

  changePassword: (
    data: ChangePasswordRequest,
  ): Promise<GenericResponse<Record<string, never>>> =>
    apiClient.post('/api/v1/auth/change-password', data).then((r) => r.data),

  resetPassword: (
    data: ResetPasswordRequest,
  ): Promise<GenericResponse<{ user_id: number; temporary_password?: string; must_change_password?: boolean }>> =>
    apiClient.post('/api/v1/auth/reset-password', data).then((r) => r.data),
};
