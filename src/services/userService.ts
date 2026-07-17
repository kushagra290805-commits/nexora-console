import { apiClient } from '../api/client';
import type { GenericResponse, UserSummary } from '../types/auth';

export const userService = {
  getUsers: async (): Promise<GenericResponse<UserSummary[]>> => {
    const res = await apiClient.get('/api/v1/users');
    return res.data;
  },
  unlockUser: async (id: number): Promise<GenericResponse> => {
    const res = await apiClient.post('/api/v1/users/' + id + '/unlock');
    return res.data;
  }
};
