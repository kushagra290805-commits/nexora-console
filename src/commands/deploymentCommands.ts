import { infrastructureManager } from '../infrastructure/infrastructureManager';
import type { InfrastructureRequest } from '../infrastructure/infrastructureRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';
import type { CompositionGraph } from '../composition/compositionGraph';

export const deploymentCommands = {
  planInfrastructure: async (graph: CompositionGraph, manifestPath: string, overrides?: Record<string, string>) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: InfrastructureRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        compositionGraph: graph,
        manifestPath,
        timestamp: Date.now()
      },
      targetProviderOverrides: overrides
    };
    
    return await infrastructureManager.planInfrastructure(request);
  }
};
