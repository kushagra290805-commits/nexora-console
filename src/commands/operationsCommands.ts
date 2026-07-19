import { operationsManager } from '../operations/operationsManager';
import type { OperationsRequest } from '../operations/operationsRequest';
import { useWorkspaceStore } from '../stores/workspaceStore';

export const operationsCommands = {
  dispatchAction: async (action: OperationsRequest['action'], payload: any) => {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    
    const request: OperationsRequest = {
      id: `req-${Date.now()}`,
      context: {
        workspaceId,
        timestamp: Date.now()
      },
      action,
      payload
    };
    
    return await operationsManager.handleRequest(request);
  }
};
