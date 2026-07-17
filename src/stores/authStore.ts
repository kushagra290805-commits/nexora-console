import { create } from 'zustand';
import { authService } from '../services/authService';
import type { AuthenticatedUser } from '../types/auth';

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthenticatedUser | null;
  permissions: string[];
  mustChangePassword: boolean;
  loading: boolean;
  checkAuth: () => Promise<void>;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  setPermissions: (permissions: string[]) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  user: null,
  permissions: [],
  mustChangePassword: false,
  loading: true,

  checkAuth: async () => {
    try {
      set({ loading: true });
      const response = await authService.checkSession();
      if (response.status === 'success' && response.data?.authenticated) {
        set({
          isAuthenticated: true,
          user: response.data.user,
          permissions: response.data.permissions ?? [],
          mustChangePassword: response.data.must_change_password ?? false,
          loading: false,
        });
      } else {
        set({ isAuthenticated: false, user: null, permissions: [], loading: false });
      }
    } catch {
      set({ isAuthenticated: false, user: null, permissions: [], loading: false });
    }
  },

  login: async (credentials) => {
    const response = await authService.login(credentials);
    if (response.status === 'success' && response.data?.authenticated) {
      set({
        isAuthenticated: true,
        user: response.data.user,
        permissions: response.data.permissions ?? [],
        mustChangePassword: response.data.must_change_password ?? false,
      });
    } else {
      throw new Error(response.message ?? 'Authentication failed');
    }
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch (e) {
      console.error('Logout error:', e);
    }
    set({ isAuthenticated: false, user: null, permissions: [], mustChangePassword: false });
  },

  setPermissions: (permissions) => set({ permissions }),
}));
