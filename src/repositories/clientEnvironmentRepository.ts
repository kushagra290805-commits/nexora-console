import { apiClient } from '../api/client';
import type {
  ClientEnvironment,
  ClientEnvironmentListResponse,
  ProjectCapabilities,
} from '../types/clientEnvironment';

export const clientEnvironmentRepository = {
  listForProject: async (projectId: string): Promise<ClientEnvironmentListResponse> => {
    const res = await apiClient.get(`/projects/${projectId}/environments`);
    return res.data;
  },
  getCapabilities: async (projectId: string): Promise<ProjectCapabilities> => {
    const res = await apiClient.get(`/projects/${projectId}/capabilities`);
    return res.data;
  },
  getEnvironment: async (envId: string): Promise<ClientEnvironment> => {
    const res = await apiClient.get(`/client-environments/${envId}`);
    return res.data;
  },
  provision: async (envId: string): Promise<ClientEnvironment> => {
    const res = await apiClient.post(`/client-environments/${envId}/provision`);
    return res.data;
  },
  deleteEnvironment: async (envId: string): Promise<void> => {
    await apiClient.delete(`/client-environments/${envId}`);
  },
};
