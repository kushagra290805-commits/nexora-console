import type { OrchestrationResponse } from './orchestrationResponse';

export interface OrchestrationResult {
  success: boolean;
  response?: OrchestrationResponse;
  errors?: string[];
  durationMs: number;
}
