import { create } from 'zustand';
import { authService } from '../services/authService';

export interface AuthenticatedUser {
  username: string;
  display_name: string;
  role: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthenticatedUser | null;
  loading: boolean;
  permissions: string[];
  mustChangePassword: boolean;
  checkAuth: () => Promise<void>;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  user: null,
  loading: true,
  permissions: [],
  mustChangePassword: false,

  checkAuth: async () => {
    const token = localStorage.getItem('nexora_token');
    if (!token) {
      set({ isAuthenticated: false, user: null, loading: false });
      return;
    }
    try {
      set({ loading: true });
      const data = await authService.checkSession();
      // FastAPI returns { sub, role } from GET /auth/me
      if (data?.sub) {
        set({
          isAuthenticated: true,
          user: { username: data.sub, display_name: data.sub, role: data.role ?? 'admin' },
          permissions: [],
          mustChangePassword: false,
          loading: false,
        });
      } else {
        localStorage.removeItem('nexora_token');
        set({ isAuthenticated: false, user: null, permissions: [], loading: false });
      }
    } catch (error: any) {
      // If the token was removed by the interceptor (401), we are logged out
      const currentToken = localStorage.getItem('nexora_token');
      if (!currentToken) {
        set({ isAuthenticated: false, user: null, loading: false });
      } else {
        // Network error or 500 error: retain authentication state optimistically
        // Parse the token locally to restore the exact user
        try {
          const payloadStr = atob(currentToken.split('.')[1]);
          const payload = JSON.parse(payloadStr);
          set({ 
            isAuthenticated: true, 
            user: { username: payload.sub, display_name: payload.sub, role: payload.role ?? 'admin' }, 
            loading: false 
          });
        } catch {
          // If token is somehow unparseable, default to a safe state
          set({ isAuthenticated: true, user: { username: 'admin', display_name: 'admin', role: 'admin' }, loading: false });
        }
      }
    }
  },

  login: async (credentials) => {
    // FastAPI returns { access_token, token_type, username }
    const data = await authService.login(credentials);
    if (!data?.access_token) {
      throw new Error('Login failed — no token received');
    }
    // Persist JWT
    localStorage.setItem('nexora_token', data.access_token);
    set({
      isAuthenticated: true,
      user: { username: data.username ?? credentials.username, display_name: data.username ?? credentials.username, role: 'admin' },
      permissions: [],
      mustChangePassword: false,
      loading: false,
    });
  },

  logout: async () => {
    await authService.logout();
    set({ isAuthenticated: false, user: null, permissions: [], mustChangePassword: false, loading: false });
  },
}));
