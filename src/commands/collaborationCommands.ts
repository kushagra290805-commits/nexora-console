import { collaborationManager } from '../collaboration/collaborationManager';
import type { CollaborationRequest } from '../collaboration/collaborationRequest';
import type { CollaborationContext } from '../collaboration/collaborationContext';
import { useWorkspaceStore } from '../stores/workspaceStore';

export const collaborationCommands = {
  dispatchAction: async (action: CollaborationRequest['action'], payload: any, userId: string = 'user-1', userRole: CollaborationContext['userRole'] = 'Client') => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    const request: CollaborationRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        projectId,
        userId,
        userRole,
        timestamp: Date.now()
      },
      action,
      payload
    };
    
    return await collaborationManager.handleRequest(request);
  }
};
