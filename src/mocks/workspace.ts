import type { Workspace, WorkspaceConfiguration, WorkspaceRuntime } from '../types/workspace';
import { WORKSPACE_PANELS } from '../constants/workspacePanels';

export const mockWorkspaceProvider = {
  openWorkspace: async (sessionId: string, projectId: string): Promise<Workspace> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const config: WorkspaceConfiguration = {
          projectId,
          sessionId,
          panels: Object.values(WORKSPACE_PANELS).map((p) => ({
            id: p.id,
            isVisible: p.defaultVisibility,
            isExpanded: true,
            position: p.defaultPosition,
          })),
        };
        const runtime: WorkspaceRuntime = {
          preview: { url: null, status: 'offline' },
          progress: { active: false, message: '', percent: 0 },
          hasUnsavedChanges: false,
          activePanelId: 'explorer',
        };
        resolve({
          id: `ws-${sessionId}`,
          state: {
            status: 'ready',
            config,
            runtime,
          },
        });
      }, 500);
    });
  },

  closeWorkspace: async (_workspaceId: string): Promise<void> => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(), 300);
    });
  },

  restoreWorkspace: async (workspaceId: string): Promise<Workspace> => {
    // For mock, just return a fake restored workspace
    return mockWorkspaceProvider.openWorkspace(workspaceId.replace('ws-', ''), 'proj-mock');
  },

  synchronizeWorkspace: async (_workspaceId: string, _payload: Record<string, unknown>): Promise<void> => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(), 300);
    });
  },

  launchPreview: async (_workspaceId: string): Promise<{ url: string }> => {
    return new Promise((resolve) => {
      setTimeout(() => resolve({ url: 'http://localhost:3000/preview' }), 1000);
    });
  },
};
