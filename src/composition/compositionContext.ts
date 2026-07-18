import type { ProjectIntelligenceModel } from '../intelligence/projectIntelligence';
import type { BrandResponse } from '../brand/brandResponse';
import type { PlannedAsset } from '../asset/assetPlanner';
import type { MediaResponse } from '../media/mediaResponse';

export interface CompositionContext {
  workspaceId: string;
  projectId: string;
  projectIntelligence?: ProjectIntelligenceModel;
  brandIdentity?: BrandResponse;
  plannedAssets?: PlannedAsset[];
  generatedMedia?: MediaResponse[];
  timestamp: number;
}
