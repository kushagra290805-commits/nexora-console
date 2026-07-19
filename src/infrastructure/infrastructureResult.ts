import type { InfrastructureResponse } from './infrastructureResponse';

export interface InfrastructureResult {
  success: boolean;
  response?: InfrastructureResponse;
  errors?: string[];
  durationMs: number;
}
