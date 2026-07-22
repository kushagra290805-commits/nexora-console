import { apiClient } from '../api/client';

export const sessionService = {
  getSessions: (params?: { search?: string; status?: string }) =>
    apiClient.get('/sessions', { params }).then((r) => r.data),

  createSession: (projectId: string, name: string) =>
    apiClient.post('/sessions', { projectId, name }).then((r) => r.data),

  updateSession: (id: string, updates: Record<string, unknown>) =>
    apiClient.patch(`/sessions/${id}`, updates).then((r) => r.data),

  deleteSession: (id: string) =>
    apiClient.delete(`/sessions/${id}`).then((r) => r.data),
};
