import { websiteGenerationOrchestrator } from '../orchestrator/websiteGenerationOrchestrator';
import type { OrchestrationRequest } from '../orchestrator/orchestrationRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';

export const orchestrationCommands = {
  startGeneration: async (phasesToRun?: string[], phasesToSkip?: string[]) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: OrchestrationRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        timestamp: Date.now()
      },
      phasesToRun,
      phasesToSkip
    };
    
    return await websiteGenerationOrchestrator.generateWebsite(request);
  }
};
