import { apiClient } from '../api/client';

export const authService = {
  /**
   * Login via FastAPI BFF → Odoo authenticate → returns JWT.
   * POST /auth/login
   */
  login: async (credentials: { username: string; password: string }) => {
    const res = await apiClient.post('/auth/login', credentials);
    return res.data; // { access_token, token_type, username }
  },

  /**
   * Validate existing JWT.
   * GET /auth/me
   */
  checkSession: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data; // { sub, role }
  },

  /**
   * Logout — clear local token (no server-side session in JWT model).
   */
  logout: async () => {
    const token = localStorage.getItem('nexora_token');
    if (!token) return false;
    await apiClient.post('/auth/logout', {}, { headers: { Authorization: 'Bearer '+token } });
    if (localStorage.getItem('nexora_token') !== token) return false;
    localStorage.removeItem('nexora_token');
    return true;
  },
};
