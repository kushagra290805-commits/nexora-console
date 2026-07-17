import type { Project, ProjectListResponse } from '../types/project';

export const MOCK_PROJECTS: Project[] = [
  {
    id: 'proj-001',
    name: 'E-commerce Storefront',
    description: 'React based online store using standard templates.',
    status: 'active',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'proj-002',
    name: 'Internal Admin Dashboard',
    description: 'Dashboard for managing operations and users.',
    status: 'active',
    createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'proj-003',
    name: 'Legacy CRM Migration',
    description: 'Draft project for planning the CRM migration.',
    status: 'draft',
    createdAt: new Date(Date.now() - 86400000 * 20).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 18).toISOString(),
  },
];

export const mockProjectProvider = {
  getProjects: async (): Promise<ProjectListResponse> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: MOCK_PROJECTS, total: MOCK_PROJECTS.length });
      }, 500);
    });
  },
  getProjectById: async (id: string): Promise<Project | null> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const project = MOCK_PROJECTS.find((p) => p.id === id);
        resolve(project || null);
      }, 300);
    });
  },
};
