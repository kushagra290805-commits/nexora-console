import { mediaManager } from '../media/mediaManager';
import type { MediaRequest } from '../media/mediaRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useMediaStore } from '../stores/mediaStore';
import type { PlannedAsset } from '../asset/assetPlanner';

export const mediaCommands = {
  generateMedia: async (plannedAsset: PlannedAsset, providerOverride?: string) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: MediaRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        timestamp: Date.now()
      },
      plannedAsset,
      providerOverride
    };
    
    return await mediaManager.generateMedia(request);
  },

  regenerateMedia: async (plannedAsset: PlannedAsset, providerOverride?: string) => {
    // In Phase 10Q, regenerate uses the same flow as generate but logically handles retries
    return await mediaCommands.generateMedia(plannedAsset, providerOverride);
  },

  cancelGeneration: (sessionId: string) => {
    useMediaStore.getState().cancelJob(sessionId);
    return true;
  }
};
