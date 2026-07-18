import type { CompositionResponse } from './compositionResponse';

export interface CompositionResult {
  success: boolean;
  response?: CompositionResponse;
  errors?: string[];
  durationMs: number;
}
