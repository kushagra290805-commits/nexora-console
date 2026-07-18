import type { BrandResponse } from './brandResponse';

export interface BrandResult {
  success: boolean;
  response?: BrandResponse;
  errors?: string[];
  durationMs: number;
}
