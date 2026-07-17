import type { Workspace } from '../types/workspace';
import { mockWorkspaceProvider } from '../mocks/workspace';
import { builderWorkspaceService } from '../services/builderWorkspaceService';

const USE_MOCKS = true;

export const workspaceRepository = {
  openWorkspace: async (sessionId: string, projectId: string): Promise<Workspace> => {
    if (USE_MOCKS) return mockWorkspaceProvider.openWorkspace(sessionId, projectId);
    return builderWorkspaceService.openWorkspace(sessionId).then((r) => r.data!);
  },

  closeWorkspace: async (workspaceId: string): Promise<void> => {
    if (USE_MOCKS) return mockWorkspaceProvider.closeWorkspace(workspaceId);
    return builderWorkspaceService.closeWorkspace(workspaceId).then(() => {});
  },

  restoreWorkspace: async (workspaceId: string): Promise<Workspace> => {
    if (USE_MOCKS) return mockWorkspaceProvider.restoreWorkspace(workspaceId);
    return builderWorkspaceService.restoreWorkspace(workspaceId).then((r) => r.data!);
  },

  synchronizeWorkspace: async (workspaceId: string, payload: Record<string, unknown>): Promise<void> => {
    if (USE_MOCKS) return mockWorkspaceProvider.synchronizeWorkspace(workspaceId, payload);
    return builderWorkspaceService.synchronizeWorkspace(workspaceId, payload).then(() => {});
  },

  launchPreview: async (workspaceId: string): Promise<{ url: string }> => {
    if (USE_MOCKS) return mockWorkspaceProvider.launchPreview(workspaceId);
    return builderWorkspaceService.launchPreview(workspaceId).then((r) => r.data!);
  },
};
