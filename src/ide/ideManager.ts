import type { IDERequest } from './ideRequest';
import type { IDEResult } from './ideResult';
import { IDESession } from './ideSession';
import { IDE_REGISTRY } from './registry/ideRegistry';
import { workspaceSync } from './workspaceSync';
import { useIDEStore } from '../stores/ideStore';
import { ideContextBuilder } from './ideContextBuilder';
import { 
  emitIDEConnected, emitIDEDisconnected, 
  emitWorkspaceOpened, emitWorkspaceSynchronized, emitIDESynchronizationFailed 
} from '../events/workspaceEvents';

export class IDEManager {
  public async connect(providerId: string): Promise<IDEResult> {
    const provider = IDE_REGISTRY.get(providerId);
    if (!provider) return { success: false, errors: [`IDE Provider not found: ${providerId}`] };

    const context = ideContextBuilder.buildContext();
    const session = new IDESession(providerId, context.workspaceId);
    session.state = 'Connecting';
    
    const request: IDERequest = { id: `req-${Date.now()}`, action: 'Connect', context };
    
    try {
      const result = await provider.connect(session, request);
      if (result.success) {
        session.state = 'Connected';
        session.connectedAt = Date.now();
        useIDEStore.getState().setActiveSession(session);
        emitIDEConnected({ providerId, sessionId: session.id });
      } else {
        session.state = 'Failed';
      }
      return result;
    } catch (e: any) {
      session.state = 'Failed';
      return { success: false, errors: [e.message] };
    }
  }

  public async openWorkspace(): Promise<IDEResult> {
    const session = useIDEStore.getState().activeSession;
    if (!session) return { success: false, errors: ['No active IDE session'] };
    
    const provider = IDE_REGISTRY.get(session.providerId);
    if (!provider) return { success: false, errors: ['Provider not found'] };

    const context = ideContextBuilder.buildContext();
    const request: IDERequest = { id: `req-${Date.now()}`, action: 'OpenWorkspace', context };
    
    const result = await provider.openWorkspace(session, request);
      emitWorkspaceOpened({ 
        workspace: { 
          id: context.workspaceId, 
          state: {
            status: 'ready',
            config: { projectId: context.projectId, sessionId: '', panels: [] },
            runtime: { preview: { url: null, status: 'offline' }, progress: { active: false, message: '', percent: 0 }, hasUnsavedChanges: false, activePanelId: null }
          }
        } 
      });
    return result;
  }

  public async synchronizeWorkspace(): Promise<IDEResult> {
    const session = useIDEStore.getState().activeSession;
    if (!session) return { success: false, errors: ['No active IDE session'] };
    
    const context = ideContextBuilder.buildContext();
    const request: IDERequest = { id: `req-${Date.now()}`, action: 'SyncFiles', context };
    
    const fileResult = await workspaceSync.syncFiles(session, request);
    if (fileResult.success) {
      emitWorkspaceSynchronized({ workspaceId: context.workspaceId });
    } else {
      emitIDESynchronizationFailed({ workspaceId: context.workspaceId, errors: fileResult.errors });
    }

    
    return fileResult;
  }

  public async disconnect(): Promise<IDEResult> {
    const session = useIDEStore.getState().activeSession;
    if (!session) return { success: false, errors: ['No active IDE session'] };
    
    const provider = IDE_REGISTRY.get(session.providerId);
    if (!provider) return { success: false, errors: ['Provider not found'] };

    const context = ideContextBuilder.buildContext();
    const request: IDERequest = { id: `req-${Date.now()}`, action: 'Disconnect', context };
    
    const result = await provider.disconnect(session, request);
    useIDEStore.getState().clearActiveSession();
    emitIDEDisconnected({ providerId: session.providerId, sessionId: session.id });
    
    return result;
  }
}

export const ideManager = new IDEManager();
