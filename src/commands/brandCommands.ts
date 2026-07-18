import { brandManager } from '../brand/brandManager';
import type { BrandRequest } from '../brand/brandRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { emitBrandAccepted } from '../events/workspaceEvents';

export const brandCommands = {
  generateBrand: async (selectedStyle?: string) => {
    // In actual usage, it would read from IntelligenceStore.
    // For now we mock the intelligence injection from tests.
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: BrandRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        timestamp: Date.now()
      },
      selectedStyle
    };
    
    return await brandManager.generateBrand(request);
  },

  refreshBrand: async (selectedStyle?: string) => {
    return await brandCommands.generateBrand(selectedStyle);
  },

  acceptBrand: (sessionId: string) => {
    emitBrandAccepted({ sessionId });
    return true;
  }
};
