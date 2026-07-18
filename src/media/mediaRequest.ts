import type { MediaContext } from './mediaContext';
import type { PlannedAsset } from '../asset/assetPlanner';

export interface MediaRequest {
  id: string;
  context: MediaContext;
  plannedAsset: PlannedAsset;
  providerOverride?: string;
}
