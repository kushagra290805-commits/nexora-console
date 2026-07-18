import type { MediaResponse } from './mediaResponse';

export interface MediaResult {
  success: boolean;
  response?: MediaResponse;
  errors?: string[];
  durationMs: number;
}
