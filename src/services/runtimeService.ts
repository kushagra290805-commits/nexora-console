import { apiClient } from '../api/client';

export const runtimeService = {
  status: () => apiClient.get('/health').then((r) => r.data),
};
