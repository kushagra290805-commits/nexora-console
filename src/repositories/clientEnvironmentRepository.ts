import { apiClient } from '../api/client';
import type {
  ClientEnvironment,
  ClientEnvironmentListResponse,
  ProjectCapabilities,
  LeadEnvironmentBinding,
} from '../types/clientEnvironment';

export const clientEnvironmentRepository = {
  getLeadBinding: async (projectId: string): Promise<LeadEnvironmentBinding> => (await apiClient.get(`/projects/${projectId}/lead-environment`)).data,
  bindLeadEnvironment: async (projectId: string, environmentId: number): Promise<LeadEnvironmentBinding> => (await apiClient.put(`/projects/${projectId}/lead-environment`, { environmentId })).data,
  issueLeadCredential: async (projectId: string, envId: string): Promise<LeadEnvironmentBinding> => (await apiClient.post(`/projects/${projectId}/lead-environment/${envId}/credential`)).data,
  rotateLeadCredential: async (projectId: string, envId: string): Promise<LeadEnvironmentBinding> => (await apiClient.post(`/projects/${projectId}/lead-environment/${envId}/credential/rotate`)).data,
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
  createEnvironment: async (projectId: string, payload: { name: string }): Promise<ClientEnvironment> => {
    const res = await apiClient.post(`/projects/${projectId}/environments`, payload);
    return res.data;
  },
  provisionModules: async (envId: string, payload: { capabilities: string[]; business_category?: string }): Promise<any> => {
    const res = await apiClient.post(`/client-environments/${envId}/provision-modules`, payload);
    return res.data;
  },
};
