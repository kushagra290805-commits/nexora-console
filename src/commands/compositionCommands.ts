import { compositionManager } from '../composition/compositionManager';
import type { CompositionRequest } from '../composition/compositionRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';
import type { ProjectIntelligenceModel } from '../intelligence/projectIntelligence';
import type { BrandResponse } from '../brand/brandResponse';
import type { PlannedAsset } from '../asset/assetPlanner';
import type { MediaResponse } from '../media/mediaResponse';
import { emitExportCompleted } from '../events/workspaceEvents';

export const compositionCommands = {
  composeProject: async (
    exportProfile?: 'react' | 'nextjs' | 'static' | 'odoo' | 'docker' | 'vps' | 'kubernetes',
    intel?: ProjectIntelligenceModel,
    brand?: BrandResponse,
    assets?: PlannedAsset[],
    media?: MediaResponse[]
  ) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: CompositionRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        projectIntelligence: intel,
        brandIdentity: brand,
        plannedAssets: assets,
        generatedMedia: media,
        timestamp: Date.now()
      },
      exportProfile
    };
    
    return await compositionManager.composeProject(request);
  },

  exportProject: (sessionId: string, target: string) => {
    // In future phases, this generates ZIP or pushes to git.
    emitExportCompleted({ sessionId, target });
    return true;
  }
};
