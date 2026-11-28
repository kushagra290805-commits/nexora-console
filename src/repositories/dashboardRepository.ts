import { apiClient } from '../api/client';
import type { DashboardData } from '../types/dashboard';

export const dashboardRepository = {
  getDashboardData: async (): Promise<DashboardData> => {
    const res = await apiClient.get('/dashboard');
    const { stats, recentActivity } = res.data;
    return {
      stats: {
        activeProjects: stats.activeProjects,
        totalTemplates: stats.totalTemplates,
        activeSessions: stats.activeSessions,
        cpuUsage: stats.cpuUsage || 0,
        odooConnected: stats.odooConnected,
      },
      recentProjects: [],
      recentSessions: [],
      recentActivity: recentActivity || [],
    };
  },
};
