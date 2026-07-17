import type { Project } from './project';
import type { Session } from './session';

export interface DashboardStats {
  activeProjects: number;
  totalTemplates: number;
  activeSessions: number;
  cpuUsage: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recentProjects: Project[];
  recentSessions: Session[];
}
