import { apiClient } from '../api/client';
import type {
  Session,
  SessionListResponse,
  CreateSessionPayload,
  BuilderConfigurationListResponse,
} from '../types/session';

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

  createSession: async (payload: CreateSessionPayload): Promise<Session> => {
    const res = await apiClient.post('/sessions', payload);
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
};

export const builderConfigurationRepository = {
  getAll: async (): Promise<BuilderConfigurationListResponse> => {
    const res = await apiClient.get('/builder-configurations');
    return res.data;
  },
};
