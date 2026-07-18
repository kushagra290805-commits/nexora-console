import type { ProjectIntelligenceModel } from '../intelligence/projectIntelligence';

export interface BrandContext {
  workspaceId: string;
  projectId: string;
  projectIntelligence?: ProjectIntelligenceModel;
  timestamp: number;
}
