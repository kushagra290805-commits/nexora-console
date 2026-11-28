import { apiClient as api } from '../api/client';

export const executionRepository = {
  async startExecution(sessionId: string): Promise<{ status: string; error?: string }> {
    const response = await api.post(`/sessions/${sessionId}/execution/start`, undefined, { timeout: 1200000 });
    return response.data;
  }
};
