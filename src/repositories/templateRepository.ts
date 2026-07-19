import { apiClient } from '../api/client';
import type { TemplateListResponse } from '../types/template';

export const templateRepository = {
  getTemplates: async (params?: { search?: string }): Promise<TemplateListResponse> => {
    const res = await apiClient.get('/templates', { params });
    return res.data;
  },

  getTemplate: async (id: number, type: string) => {
    const res = await apiClient.get(`/templates/${type}/${id}`);
    return res.data;
  },
};
