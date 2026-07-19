import { apiClient } from '../api/client';
import type { Project, ProjectListResponse } from '../types/project';

export const projectRepository = {
  getProjects: async (params?: { search?: string; status?: string }): Promise<ProjectListResponse> => {
    const res = await apiClient.get('/projects', { params });
    return res.data;
  },

  getProjectById: async (id: string): Promise<Project | null> => {
    try {
      const res = await apiClient.get(`/projects/${id}`);
      return res.data;
    } catch (err: any) {
      if (err.response?.status === 404) return null;
      throw err;
    }
  },

  createProject: async (data: Partial<Project>): Promise<Project> => {
    const res = await apiClient.post('/projects', data);
    return res.data;
  },

  updateProject: async (id: string, data: Partial<Project>): Promise<Project> => {
    const res = await apiClient.patch(`/projects/${id}`, data);
    return res.data;
  },

  deleteProject: async (id: string): Promise<void> => {
    await apiClient.delete(`/projects/${id}`);
  },
};
