import axios from 'axios';
import toast from 'react-hot-toast';

export const apiClient = axios.create({
  baseURL: '',   // Relative — Vite proxy forwards /api/** to Odoo in dev
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Wrap requests in JSON-RPC format
apiClient.interceptors.request.use((config) => {
  if (config.method?.toLowerCase() === 'post') {
    config.data = {
      jsonrpc: '2.0',
      params: config.data || {}
    };
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    // Unwrap JSON-RPC response
    if (response.data && response.data.jsonrpc === '2.0') {
      if (response.data.error) {
        const odooError = response.data.error;
        toast.error(odooError.data?.message || 'Server error occurred');
        return Promise.reject(odooError);
      }
      if (response.data.result) {
        const result = response.data.result;
        // Business logic error returned as 200 OK by Odoo
        if (result.status === 'error') {
          if (result.code === 401 || result.code === 403) {
            toast.error(result.message || 'Authentication required');
            window.dispatchEvent(new Event('auth:unauthorized'));
          } else {
            toast.error(result.message || 'An error occurred');
          }
          return Promise.reject(result);
        }
        // Success
        response.data = result;
      }
    }
    return response;
  },
  (error) => {
    if (error.response) {
      const status = error.response.status;
      if (status === 401 || status === 403) {
        toast.error('Authentication required');
        window.dispatchEvent(new Event('auth:unauthorized'));
      } else if (status === 404) {
        toast.error('Resource not found');
      } else if (status >= 500) {
        toast.error('Server error occurred');
      }
    } else if (error.request) {
      toast.error('Network error. Please check your connection.');
    }
    return Promise.reject(error);
  }
);
