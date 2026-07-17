import { apiClient } from '../api/client';
import type { Project, ProjectListResponse } from '../types/project';
import type { GenericResponse } from '../types/auth';

export const projectService = {
  getProjects: (): Promise<GenericResponse<ProjectListResponse>> =>
    apiClient.post('/api/v1/projects/list').then((r) => r.data),

  getProjectById: (id: string): Promise<GenericResponse<Project>> =>
    apiClient.post('/api/v1/projects/get', { id }).then((r) => r.data),
};
