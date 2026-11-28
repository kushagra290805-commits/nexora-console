import axios, { type AxiosInstance } from 'axios';
import toast from 'react-hot-toast';

// ─── Global API Client ─────────────────────────────────────────────────
const createApiClient = (): AxiosInstance => {
  const instance = axios.create({
    baseURL: '/api/v1',
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    timeout: 30000,
  });

  // ─── Request Interceptor ───────────────────────────────────────────
  const sentTokens = new WeakMap<object, string>();
  instance.interceptors.request.use((config) => {
    const login = config.url === '/auth/login';
    if (!login) {
      const token = localStorage.getItem('nexora_token');
      if (token && !config.headers.has('Authorization')) config.headers.set('Authorization', `Bearer ${token}`);
      const sent = config.headers.get('Authorization');
      if (typeof sent === 'string' && sent.startsWith('Bearer ')) sentTokens.set(config, sent.slice(7));
    }
    return config;
  });

  // ─── Response Interceptor ─────────────────────────────────────────
  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      // Superseded preview requests are expected lifecycle cancellation.
      if (axios.isCancel(error)) return Promise.reject(error);
      if (!error.response) {
        toast.error('Network error — backend may be offline');
        return Promise.reject(error);
      }
      const { status, data } = error.response;

      const suppressToast = error.config?.headers?.['X-Suppress-Toast'];

      // Expired/invalid token: session cleanup must happen even for suppressed requests.
      if (status === 401) {
        const sent = error.config && sentTokens.get(error.config);
        if (sent && localStorage.getItem('nexora_token') === sent) {
          localStorage.removeItem('nexora_token');
          window.dispatchEvent(new Event('auth:unauthorized'));
          if (!suppressToast) toast.error('Session expired. Please log in again.');
        }
        return Promise.reject(error);
      }

      if (!suppressToast) {
        if (status === 403) {
          toast.error('Access denied.');
        } else if (status === 404) {
          // 404s are handled by callers
        } else if (status === 422) {
          const detail = data?.detail;
          if (Array.isArray(detail)) {
            detail.forEach((err: any) => toast.error(err.msg || 'Validation error'));
          } else {
            toast.error(detail || 'Validation error');
          }
        } else if (status >= 500) {
          toast.error(data?.detail || 'Server error occurred');
        }
      }

      return Promise.reject(error);
    }
  );

  return instance;
};

export const apiClient = createApiClient();
