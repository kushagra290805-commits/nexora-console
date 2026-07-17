import type { Project, ProjectListResponse } from '../types/project';
import { mockProjectProvider } from '../mocks/projects';
// import { projectService } from '../services/projectService'; // For future use

const USE_MOCKS = true;

export const projectRepository = {
  getProjects: async (): Promise<ProjectListResponse> => {
    if (USE_MOCKS) {
      return mockProjectProvider.getProjects();
    }
    // const res = await projectService.getProjects();
    // return res.data;
    throw new Error('Not implemented');
  },
  getProjectById: async (id: string): Promise<Project | null> => {
    if (USE_MOCKS) {
      return mockProjectProvider.getProjectById(id);
    }
    // const res = await projectService.getProjectById(id);
    // return res.data;
    throw new Error('Not implemented');
  }
};
