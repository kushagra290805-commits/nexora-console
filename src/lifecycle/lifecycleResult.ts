import type { LifecycleResponse } from './lifecycleResponse';

export interface LifecycleResult {
  success: boolean;
  response?: LifecycleResponse;
  errors?: string[];
  durationMs: number;
}
