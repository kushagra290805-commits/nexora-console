import { businessKnowledgeManager } from '../businessKnowledge/businessKnowledgeManager';
import type { BusinessKnowledgeRequest } from '../businessKnowledge/businessKnowledgeRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';

export const businessKnowledgeCommands = {
  discoverBusiness: async (seedData?: { businessName?: string; websiteUrl?: string; manualInputs?: Record<string, any> }, providersToUse?: string[]) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: BusinessKnowledgeRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        seedData,
        timestamp: Date.now()
      },
      providersToUse
    };
    
    return await businessKnowledgeManager.discoverBusiness(request);
  }
};
