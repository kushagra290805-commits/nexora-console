import { apiClient } from '../api/client';

export const templateService = {
  getTemplates: (params?: { search?: string }) =>
    apiClient.get('/templates', { params }).then((r) => r.data),
};
