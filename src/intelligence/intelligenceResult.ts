import type { IntelligenceResponse } from './intelligenceResponse';

export interface IntelligenceResult {
  success: boolean;
  response?: IntelligenceResponse;
  errors?: string[];
  durationMs: number;
}
