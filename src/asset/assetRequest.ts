import type { AssetContext } from './assetContext';

export interface AssetRequest {
  id: string;
  context: AssetContext;
  requestedSections?: string[];
}
