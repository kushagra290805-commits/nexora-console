import { workspaceRepository } from '../repositories/workspaceRepository';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { emitWorkspaceOpened, emitWorkspaceClosed, emitWorkspaceRestored, emitWorkspaceSynchronized, emitPreviewLaunched } from '../events/workspaceEvents';

export const workspaceCommands = {
  openWorkspace: async (sessionId: string, projectId: string) => {
    const workspace = await workspaceRepository.openWorkspace(sessionId, projectId);
    useWorkspaceStore.getState().setActiveWorkspace(workspace.id, sessionId, projectId);
    useWorkspaceStore.getState().updateState(workspace.state);
    emitWorkspaceOpened({ workspace });
    return workspace;
  },

  closeWorkspace: async () => {
    const activeWorkspaceId = useWorkspaceStore.getState().activeWorkspaceId;
    if (!activeWorkspaceId) return;
    
    await workspaceRepository.closeWorkspace(activeWorkspaceId);
    useWorkspaceStore.getState().setActiveWorkspace(null);
    useWorkspaceStore.getState().updateState({ status: 'disconnected' });
    emitWorkspaceClosed({ workspaceId: activeWorkspaceId });
  },

  restoreWorkspace: async (workspaceId: string) => {
    const workspace = await workspaceRepository.restoreWorkspace(workspaceId);
    useWorkspaceStore.getState().setActiveWorkspace(workspace.id, workspace.state.config.sessionId, workspace.state.config.projectId);
    useWorkspaceStore.getState().updateState(workspace.state);
    emitWorkspaceRestored({ workspace });
    return workspace;
  },

  synchronizeWorkspace: async (payload: Record<string, unknown>) => {
    const activeWorkspaceId = useWorkspaceStore.getState().activeWorkspaceId;
    if (!activeWorkspaceId) return;

    await workspaceRepository.synchronizeWorkspace(activeWorkspaceId, payload);
    emitWorkspaceSynchronized({ workspaceId: activeWorkspaceId });
  },

  launchPreview: async () => {
    const activeWorkspaceId = useWorkspaceStore.getState().activeWorkspaceId;
    if (!activeWorkspaceId) return;

    const { url } = await workspaceRepository.launchPreview(activeWorkspaceId);
    emitPreviewLaunched({ url });
    
    useWorkspaceStore.getState().updateRuntime({ 
      preview: { url, status: 'building' } 
    });
    
    // Simulate build finishing
    setTimeout(() => {
      useWorkspaceStore.getState().updateRuntime({ 
        preview: { url, status: 'live' } 
      });
    }, 2000);
  },
  
  togglePanelVisibility: (panelId: string, isVisible: boolean) => {
    useWorkspaceStore.getState().updatePanel(panelId, { isVisible });
  },
  
  setActivePanel: (panelId: string) => {
    useWorkspaceStore.getState().setActivePanel(panelId);
  }
};
