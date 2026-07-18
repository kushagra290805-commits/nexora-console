import type { ProjectIntelligenceModel } from '../intelligence/projectIntelligence';
import type { BrandResponse } from '../brand/brandResponse';

export interface AssetContext {
  workspaceId: string;
  projectId: string;
  projectIntelligence?: ProjectIntelligenceModel;
  brandIdentity?: BrandResponse;
  timestamp: number;
}
