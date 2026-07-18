import type { PlannedAsset } from './assetPlanner';

export interface AssetResponse {
  plannedAssets: PlannedAsset[];
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
