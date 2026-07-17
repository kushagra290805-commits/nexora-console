import { apiClient } from '../api/client';
import type { Workspace } from '../types/workspace';
import type { GenericResponse } from '../types/auth';

export const builderWorkspaceService = {
  openWorkspace: (sessionId: string): Promise<GenericResponse<Workspace>> =>
    apiClient.post('/api/v1/workspace/open', { sessionId }).then((r) => r.data),

  restoreWorkspace: (workspaceId: string): Promise<GenericResponse<Workspace>> =>
    apiClient.post('/api/v1/workspace/restore', { workspaceId }).then((r) => r.data),

  closeWorkspace: (workspaceId: string): Promise<GenericResponse<void>> =>
    apiClient.post('/api/v1/workspace/close', { workspaceId }).then((r) => r.data),

  synchronizeWorkspace: (workspaceId: string, payload: Record<string, unknown>): Promise<GenericResponse<Record<string, unknown>>> =>
    apiClient.post('/api/v1/workspace/sync', { workspaceId, payload }).then((r) => r.data),

  launchPreview: (workspaceId: string): Promise<GenericResponse<{ url: string }>> =>
    apiClient.post('/api/v1/workspace/preview', { workspaceId }).then((r) => r.data),
};
