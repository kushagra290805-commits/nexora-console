import { apiClient } from '../api/client';

export const templateService = {
  list: async () => {
    const res = await apiClient.get('/api/v1/templates');
    return res.data;
  }
};
