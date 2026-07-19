import { apiClient } from '../api/client';
import type { Session, SessionListResponse } from '../types/session';

export const sessionRepository = {
  getSessions: async (params?: { search?: string; status?: string }): Promise<SessionListResponse> => {
    const res = await apiClient.get('/sessions', { params });
    return res.data;
  },

  getSession: async (id: string): Promise<Session | null> => {
    try {
      const res = await apiClient.get(`/sessions/${id}`);
      return res.data;
    } catch (err: any) {
      if (err.response?.status === 404) return null;
      throw err;
    }
  },

  createSession: async (projectId: string, name: string): Promise<Session> => {
    const res = await apiClient.post('/sessions', { projectId, name });
    return res.data;
  },

  resumeSession: async (id: string): Promise<void> => {
    await apiClient.post(`/sessions/${id}/resume`);
  },

  pauseSession: async (id: string): Promise<void> => {
    await apiClient.post(`/sessions/${id}/pause`);
  },

  terminateSession: async (id: string): Promise<void> => {
    await apiClient.post(`/sessions/${id}/terminate`);
  },

  restartSession: async (id: string): Promise<void> => {
    await apiClient.post(`/sessions/${id}/restart`);
  },

  deleteSession: async (id: string): Promise<void> => {
    await apiClient.delete(`/sessions/${id}`);
  },

  // Legacy compat — maps to pause/resume
  updateSession: async (id: string, updates: Partial<Session>): Promise<Session> => {
    if (updates.status === 'active') {
      await apiClient.post(`/sessions/${id}/resume`);
    } else if (updates.status === 'idle') {
      await apiClient.post(`/sessions/${id}/pause`);
    } else if (updates.status === 'terminated') {
      await apiClient.post(`/sessions/${id}/terminate`);
    }
    const res = await apiClient.get(`/sessions/${id}`);
    return res.data;
  },
};
