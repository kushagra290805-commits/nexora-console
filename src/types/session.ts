export interface Session {
  id: string;
  name: string;
  projectId: string;
  startedAt: string;
  createdAt: string;
  updatedAt: string;
  lastOpened: string | null;
  status: 'active' | 'idle' | 'terminated' | 'archived';
  environment: string;
}

export interface SessionListResponse {
  data: Session[];
  total: number;
}
