import { apiClient } from '../api/client';

export const projectService = {
  getProjects: (params?: { search?: string; status?: string }) =>
    apiClient.get('/projects', { params }).then((r) => r.data),

  getProject: (id: string) =>
    apiClient.get(`/projects/${id}`).then((r) => r.data),
};
