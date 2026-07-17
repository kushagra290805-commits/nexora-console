import { apiClient } from '../api/client';
import type { TemplateListResponse } from '../types/template';
import type { GenericResponse } from '../types/auth';

export const templateService = {
  getTemplates: (): Promise<GenericResponse<TemplateListResponse>> =>
    apiClient.post('/api/v1/templates/list').then((r) => r.data),
};
