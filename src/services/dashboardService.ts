import { apiClient } from '../api/client';

export const dashboardService = {
  // Maps to GET /dashboard on the FastAPI BFF
  getStats: () => apiClient.get('/dashboard').then((r) => r.data),
};
