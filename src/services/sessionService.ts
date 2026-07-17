import { apiClient } from '../api/client';
import type { GenericResponse, SessionInfo } from '../types/auth';

export const sessionService = {
  getSessions: async (): Promise<GenericResponse<SessionInfo[]>> => {
    const res = await apiClient.get('/api/v1/sessions');
    return res.data;
  },
  forceLogout: async (id: number): Promise<GenericResponse> => {
    const res = await apiClient.post('/api/v1/sessions/' + id + '/force-logout');
    return res.data;
  }
};
