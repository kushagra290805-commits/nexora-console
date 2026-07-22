import { apiClient as api } from '../api/client';

export interface AssistantResponse {
  status: string;
  response?: string;
  error?: string;
}

export const assistantRepository = {
  async execute(sessionId: string, intent: string, prompt: string, context?: Record<string, any>): Promise<AssistantResponse> {
    const response = await api.post(`/sessions/${sessionId}/assistant/execute`, {
      intent,
      prompt,
      context
    });
    return response.data;
  },

  async approvePatch(sessionId: string, filePath: string, content: string): Promise<AssistantResponse> {
    const response = await api.post(`/sessions/${sessionId}/assistant/approve`, {
      file_path: filePath,
      content
    });
    return response.data;
  }
};
