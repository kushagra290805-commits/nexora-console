import { apiClient } from '../api/client';
import type { DashboardData } from '../types/dashboard';
import type { GenericResponse } from '../types/auth';

export const dashboardService = {
  getDashboardData: (): Promise<GenericResponse<DashboardData>> =>
    apiClient.post('/api/v1/dashboard/stats').then((r) => r.data),
};
