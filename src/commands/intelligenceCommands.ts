import { intelligenceManager } from '../intelligence/intelligenceManager';
import type { IntelligenceRequest } from '../intelligence/intelligenceRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';

export const intelligenceCommands = {
  analyzeRequirements: async (rawRequirements: string) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: IntelligenceRequest = {
      id: `req-${Date.now()}`,
      rawRequirements,
      context: {
        workspaceId,
        projectId,
        timestamp: Date.now()
      }
    };
    
    return await intelligenceManager.analyzeRequirements(request);
  },

  refreshAnalysis: async (rawRequirements: string) => {
    return await intelligenceCommands.analyzeRequirements(rawRequirements);
  },

  acceptRecommendation: (category: string, selection: string) => {
    // In future phases, this triggers actual Builder changes.
    // For foundation, just acknowledge it.
    console.log(`Accepted Recommendation - Category: ${category}, Selection: ${selection}`);
    return true;
  }
};
