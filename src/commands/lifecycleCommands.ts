import { lifecycleManager } from '../lifecycle/lifecycleManager';
import type { LifecycleRequest } from '../lifecycle/lifecycleRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';

export const lifecycleCommands = {
  dispatchAction: async (action: LifecycleRequest['action'], payload: any) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'proj-123';
    
    const request: LifecycleRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        userId: 'system',
        timestamp: Date.now()
      },
      action,
      payload
    };
    
    return await lifecycleManager.handleRequest(request);
  }
};
