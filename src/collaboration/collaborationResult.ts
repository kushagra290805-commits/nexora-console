import type { CollaborationResponse } from './collaborationResponse';

export interface CollaborationResult {
  success: boolean;
  response?: CollaborationResponse;
  errors?: string[];
  durationMs: number;
}
