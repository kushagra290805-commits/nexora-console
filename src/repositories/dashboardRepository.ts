import type { DashboardData } from '../types/dashboard';
import { mockDashboardProvider } from '../mocks/dashboard';
// import { dashboardService } from '../services/dashboardService'; // For future use

const USE_MOCKS = true;

export const dashboardRepository = {
  getDashboardData: async (): Promise<DashboardData> => {
    if (USE_MOCKS) {
      return mockDashboardProvider.getDashboardData();
    }
    // const res = await dashboardService.getDashboardData();
    // return res.data;
    throw new Error('Not implemented');
  },
};
