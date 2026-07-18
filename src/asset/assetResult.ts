import type { AssetResponse } from './assetResponse';

export interface AssetResult {
  success: boolean;
  response?: AssetResponse;
  errors?: string[];
  durationMs: number;
}
