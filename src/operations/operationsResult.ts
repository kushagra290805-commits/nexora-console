import type { OperationsResponse } from './operationsResponse';

export interface OperationsResult {
  success: boolean;
  response?: OperationsResponse;
  errors?: string[];
  durationMs: number;
}
