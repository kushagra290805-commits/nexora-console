import { apiClient as api } from '../api/client';
import type { Session } from '../types/session';

export interface PlannerRequirements {
  business_name?: string;
  industry?: string;
  required_pages?: string;
  features?: string;
  [key: string]: any;
}

export interface PlannerStatus {
  review?: Session['review'];
  activeVersionId?: string | null;
  status: string;
  plan_id?: number;
  session_status?: string;
  has_active_version?: boolean;
  requirements?: PlannerRequirements;
  blueprint?: {
    information_architecture: string;
    seo_requirements: string;
  };
  stages?: any[];
}

export const plannerRepository = {
  async startPlanning(sessionId: string, requirements: Record<string, any>): Promise<{ status: string; job_id?: number; error?: string }> {
    const response = await api.post(`/sessions/${sessionId}/planner/start`, { requirements }, { timeout: 300000 });
    return response.data;
  },

  async getPlanStatus(sessionId: string, signal?: AbortSignal): Promise<PlannerStatus> {
    const response = await api.get(`/sessions/${sessionId}/planner/status`, { signal });
    return response.data;
  }
};
