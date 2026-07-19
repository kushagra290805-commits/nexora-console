export interface Session {
  id: string;
  name: string;
  projectId: string;
  sessionUuid?: string;
  startedAt: string;
  closedAt?: string;
  lastActivity?: string;
  createdAt: string;
  updatedAt: string;
  lastOpened?: string | null;
  status: 'active' | 'idle' | 'terminated' | 'archived';
  environment: string;
  runtimeState?: string;
  runtimeHealth?: 'healthy' | 'degraded' | 'error' | 'unknown';
  lifecyclePhase?: string;
  notes?: string;
}

export interface SessionListResponse {
  data: Session[];
  total: number;
}
