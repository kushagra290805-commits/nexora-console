import { apiClient as api } from '../api/client';

export interface PlannerStatus {
  status: string;
  blueprint?: {
    information_architecture: string;
    seo_requirements: string;
  };
  stages?: any[];
}

export const plannerRepository = {
  async startPlanning(sessionId: string, requirements: Record<string, any>): Promise<{ status: string; job_id?: number; error?: string }> {
    const response = await api.post(`/sessions/${sessionId}/planner/start`, { requirements });
    return response.data;
  },

  async getPlanStatus(sessionId: string): Promise<PlannerStatus> {
    const response = await api.get(`/sessions/${sessionId}/planner/status`);
    return response.data;
  }
};
