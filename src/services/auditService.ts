import { apiClient } from '../api/client';

export const auditService = {
  getLogs: (limit = 50, offset = 0) =>
    apiClient.get('/audit', { params: { limit, offset } }).then((r) => r.data),
};
