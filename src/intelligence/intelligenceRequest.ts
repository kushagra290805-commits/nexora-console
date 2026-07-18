import type { IntelligenceContext } from './intelligenceContext';

export interface IntelligenceRequest {
  id: string;
  rawRequirements: string;
  context: IntelligenceContext;
}
