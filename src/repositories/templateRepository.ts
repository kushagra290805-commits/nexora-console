import type { TemplateListResponse } from '../types/template';
import { mockTemplateProvider } from '../mocks/templates';
// import { templateService } from '../services/templateService'; // For future use

const USE_MOCKS = true;

export const templateRepository = {
  getTemplates: async (): Promise<TemplateListResponse> => {
    if (USE_MOCKS) {
      return mockTemplateProvider.getTemplates();
    }
    // const res = await templateService.getTemplates();
    // return res.data;
    throw new Error('Not implemented');
  },
};
