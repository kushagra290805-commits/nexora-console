export interface Template {
  id: string;
  odooId?: number;
  name: string;
  description?: string;
  category: string;
  categories?: string[];
  type?: 'frontend' | 'backend';
  framework?: string;
  version: string;
  isOfficial: boolean;
  tags?: string[];
  code?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TemplateListResponse {
  data: Template[];
  total: number;
}
