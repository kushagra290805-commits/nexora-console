export interface Template {
  id: string;
  name: string;
  category: string;
  version: string;
  isOfficial: boolean;
}

export interface TemplateListResponse {
  data: Template[];
  total: number;
}
