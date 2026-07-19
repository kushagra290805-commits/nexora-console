import type { Project } from './project';
import type { Session } from './session';

export interface DashboardStats {
  activeProjects: number;
  totalTemplates: number;
  activeSessions: number;
  cpuUsage: number;
  pendingReviews?: number;
  odooConnected?: boolean;
}

export interface ActivityEvent {
  type: string;
  title: string;
  status: string;
  timestamp: string;
}

export interface DashboardData {
  stats: DashboardStats;
  recentProjects: Project[];
  recentSessions: Session[];
  recentActivity?: ActivityEvent[];
}
