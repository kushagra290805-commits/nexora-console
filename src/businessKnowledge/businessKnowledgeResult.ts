import type { BusinessKnowledgeResponse } from './businessKnowledgeResponse';

export interface BusinessKnowledgeResult {
  success: boolean;
  response?: BusinessKnowledgeResponse;
  errors?: string[];
  durationMs: number;
}
