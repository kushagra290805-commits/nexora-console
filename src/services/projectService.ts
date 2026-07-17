import { apiClient } from '../api/client';

export const projectService = {
  list: async () => {
    const res = await apiClient.get('/api/v1/projects');
    return res.data;
  },
  get: async (id: string) => {
    const res = await apiClient.get('/api/v1/projects/' + id);
    return res.data;
  },
  create: async (data: any) => {
    const res = await apiClient.post('/api/v1/projects', data);
    return res.data;
  }
};
