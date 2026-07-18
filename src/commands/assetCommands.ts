import { assetManager } from '../asset/assetManager';
import type { AssetRequest } from '../asset/assetRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useAssetLibraryStore } from '../stores/assetLibraryStore';
import type { ProjectIntelligenceModel } from '../intelligence/projectIntelligence';
import type { BrandResponse } from '../brand/brandResponse';

export const assetCommands = {
  planAssets: async (intel: ProjectIntelligenceModel, brand: BrandResponse, requestedSections?: string[]) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: AssetRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        timestamp: Date.now(),
        projectIntelligence: intel,
        brandIdentity: brand
      },
      requestedSections
    };
    
    return await assetManager.planAssets(request);
  },

  approveAsset: (assetId: string) => {
    useAssetLibraryStore.getState().approveAsset(assetId);
    return true;
  },

  regenerateAssets: (type?: string) => {
    useAssetLibraryStore.getState().markForRegeneration(type);
    return true;
  }
};
