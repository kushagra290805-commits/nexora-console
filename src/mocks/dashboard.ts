import type { DashboardData } from '../types/dashboard';
import { MOCK_PROJECTS } from './projects';
import { MOCK_SESSIONS } from './sessions';
import type { Session } from '../types/session';
import { MOCK_TEMPLATES } from './templates';

export const mockDashboardProvider = {
  getDashboardData: async (): Promise<DashboardData> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          stats: {
            activeProjects: MOCK_PROJECTS.filter((p) => p.status === 'active').length,
            totalTemplates: MOCK_TEMPLATES.length,
            activeSessions: MOCK_SESSIONS.filter((s: Session) => s.status === 'running').length,
            cpuUsage: 34,
          },
          recentProjects: MOCK_PROJECTS.slice(0, 5),
          recentSessions: MOCK_SESSIONS.slice(0, 5),
        });
      }, 500);
    });
  },
};
