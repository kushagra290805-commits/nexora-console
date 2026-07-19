import type { BusinessKnowledgeModel } from './businessKnowledgeModel';

export interface BusinessKnowledgeResponse {
  model: BusinessKnowledgeModel;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
