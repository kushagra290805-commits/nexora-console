import { apiClient } from '../api/client';

export const runtimeService = {
  status: async () => {
    const res = await apiClient.get('/api/v1/runtime/status');
    return res.data;
  }
};
