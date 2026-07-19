export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'archived' | 'draft' | 'review' | 'approval' | 'cancelled';
  client?: string;
  clientId?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectListResponse {
  data: Project[];
  total: number;
}
