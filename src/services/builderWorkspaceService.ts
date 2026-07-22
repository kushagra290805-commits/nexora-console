import { apiClient } from '../api/client';

export const builderWorkspaceService = {
  openWorkspace: (sessionId: string) =>
    apiClient.post('/workspace/open', { sessionId }).then((r) => r.data),

  restoreWorkspace: (workspaceId: string) =>
    apiClient.post('/workspace/restore', { workspaceId }).then((r) => r.data),

  closeWorkspace: (workspaceId: string) =>
    apiClient.post('/workspace/close', { workspaceId }).then((r) => r.data),

  syncWorkspace: (workspaceId: string, payload: unknown) =>
    apiClient.post('/workspace/sync', { workspaceId, payload }).then((r) => r.data),

  previewWorkspace: (workspaceId: string) =>
    apiClient.post('/workspace/preview', { workspaceId }).then((r) => r.data),
};
