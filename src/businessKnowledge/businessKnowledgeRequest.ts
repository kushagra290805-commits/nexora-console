import type { BusinessKnowledgeContext } from './businessKnowledgeContext';

export interface BusinessKnowledgeRequest {
  id: string;
  context: BusinessKnowledgeContext;
  providersToUse?: string[]; // e.g., ['google', 'website']
}
