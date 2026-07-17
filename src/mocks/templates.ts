import type { Template, TemplateListResponse } from '../types/template';

export const MOCK_TEMPLATES: Template[] = [
  {
    id: 'tpl-001',
    name: 'Standard React App',
    category: 'Frontend',
    version: '1.2.0',
    isOfficial: true,
  },
  {
    id: 'tpl-002',
    name: 'Admin Dashboard Starter',
    category: 'Frontend',
    version: '1.0.5',
    isOfficial: true,
  },
  {
    id: 'tpl-003',
    name: 'Landing Page Minimal',
    category: 'Marketing',
    version: '2.1.0',
    isOfficial: false,
  },
];

export const mockTemplateProvider = {
  getTemplates: async (): Promise<TemplateListResponse> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: MOCK_TEMPLATES, total: MOCK_TEMPLATES.length });
      }, 500);
    });
  },
};
