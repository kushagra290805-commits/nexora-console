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
    let user: AuthenticatedUser | null = null;

    if (token) {
      set({ loading: true });
      const pendingState: AuthState = useAuthStore.getState();
      const identity = await authService.checkSession().catch(() => null);

      // A later check, login, or logout owns the state after it changes.
      if (useAuthStore.getState() !== pendingState) return;

      if (
        localStorage.getItem('nexora_token') === token &&
        typeof identity?.sub === 'string' &&
        identity.sub.trim().length > 0 &&
        ['super_admin', 'admin', 'developer', 'viewer', 'client', 'none'].includes(identity.role)
      ) {
        user = { username: identity.sub, display_name: identity.sub, role: identity.role };
      }
    }

    set({
      isAuthenticated: user !== null,
      user,
      permissions: [],
      mustChangePassword: false,
      loading: false,
    });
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
      user: { username: data.username ?? credentials.username, display_name: data.username ?? credentials.username, role: data.role },
      permissions: [],
      mustChangePassword: false,
      loading: false,
    });
  },

  logout: async () => {
    if (!(await authService.logout()) && localStorage.getItem("nexora_token")) return;
    set({ isAuthenticated: false, user: null, permissions: [], mustChangePassword: false, loading: false });
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('auth:unauthorized', () => {
    if (!localStorage.getItem('nexora_token')) {
      useAuthStore.setState({ isAuthenticated: false, user: null, permissions: [], mustChangePassword: false, loading: false });
    }
  });
}
