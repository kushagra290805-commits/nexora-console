export interface AuthenticatedUser {
  id: number;
  username: string;
  display_name: string;
  role: 'super_admin' | 'admin' | 'developer' | 'viewer' | 'none';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
}

export interface ResetPasswordRequest {
  user_id: number;
  new_password?: string;
}

export interface LoginResponse {
  authenticated: boolean;
  user: AuthenticatedUser;
  permissions: string[];
  must_change_password: boolean;
}

export interface SessionResponse {
  authenticated: boolean;
  user: AuthenticatedUser;
  permissions: string[];
  must_change_password: boolean;
}

export interface UserSummary {
  id: number;
  username: string;
  display_name: string;
  active: boolean;
  account_locked: boolean;
  must_change_password: boolean;
  is_nexora_user: boolean;
}

export interface SessionInfo {
  id: number;
  user_id: number;
  username: string;
  ip_address: string;
  browser: string;
  status: 'active' | 'logged_out' | 'forced_logout';
  create_date: string;
  logout_time: string | null;
}

export interface AuditLog {
  id: number;
  user_id: number | null;
  username: string | null;
  action: string;
  ip_address: string;
  result: string;
  session_id?: string;
  create_date: string;
}

export interface AuditLogsResponse {
  logs: AuditLog[];
  total: number;
  limit: number;
  offset: number;
}

/** Machine-readable error codes from the backend error_codes.py module. */
export type AuthErrorCode =
  | 'AUTH_001'    // Invalid credentials
  | 'AUTH_002'    // Account locked
  | 'AUTH_003'    // Session invalid
  | 'AUTH_004'    // Session force-logged-out
  | 'AUTH_005'    // Unauthorized
  | 'AUTH_006'    // Password change failed
  | 'AUTH_007'    // Password reset failed
  | 'AUTHZ_001'   // Forbidden
  | 'AUTHZ_002'   // Insufficient role
  | 'USER_001'    // User not found
  | 'USER_002'    // User create failed
  | 'SESSION_001' // Session not found
  | 'SYS_001'     // Internal error
  | 'SYS_002'     // Validation error
  | 'SYS_003';    // Not found

/**
 * Standardized API response envelope.
 * React MUST branch on `error_code`, NOT on `message` strings.
 * Always provide an explicit type parameter.
 */
export interface GenericResponse<T = unknown> {
  status: 'success' | 'error';
  message: string;
  code?: number;
  error_code?: AuthErrorCode;
  data?: T;
}
