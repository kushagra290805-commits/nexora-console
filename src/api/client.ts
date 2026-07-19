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
  instance.interceptors.request.use((config) => {
    // Attach JWT token if present
    const token = localStorage.getItem('nexora_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  });

  // ─── Response Interceptor ─────────────────────────────────────────
  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (!error.response) {
        toast.error('Network error — backend may be offline');
        return Promise.reject(error);
      }
      const { status, data } = error.response;

      if (status === 401) {
        localStorage.removeItem('nexora_token');
        window.dispatchEvent(new Event('auth:unauthorized'));
        toast.error('Session expired. Please log in again.');
      } else if (status === 403) {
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

      return Promise.reject(error);
    }
  );

  return instance;
};

export const apiClient = createApiClient();
