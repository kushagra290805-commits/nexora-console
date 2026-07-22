import { apiClient } from '../api/client';

export type WorkspaceState = 'AVAILABLE' | 'FEATURE_UNAVAILABLE' | 'NOT_FOUND' | 'NETWORK_ERROR' | 'PERMISSION_DENIED';

export interface WorkspaceNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  path: string;
  size: number;
  modifiedAt: number;
  children?: WorkspaceNode[];
}

export interface WorkspaceFile {
  path: string;
  content: string;
  size: number;
  readonly: boolean;
}

export interface PreviewStatus {
  previewUrl: string | null;
  status: string;
  health: string;
}

export class WorkspaceError extends Error {
  constructor(public state: WorkspaceState, message: string) {
    super(message);
    this.name = 'WorkspaceError';
  }
}

export const mapErrorState = (err: any): WorkspaceState => {
  if (err.response) {
    switch (err.response.status) {
      case 404: return 'NOT_FOUND';
      case 403: return 'PERMISSION_DENIED';
      case 501: return 'FEATURE_UNAVAILABLE';
      default: return 'NETWORK_ERROR';
    }
  }
  return 'NETWORK_ERROR';
};

export const workspaceRepository = {
  getFileTree: async (sessionId: string): Promise<WorkspaceNode[]> => {
    try {
      const res = await apiClient.get(`/sessions/${sessionId}/files`);
      return res.data;
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },
  
  getFileContent: async (sessionId: string, path: string): Promise<WorkspaceFile> => {
    try {
      const res = await apiClient.get(`/sessions/${sessionId}/files/content`, { params: { path } });
      return res.data;
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  saveFile: async (sessionId: string, path: string, content: string): Promise<void> => {
    try {
      await apiClient.put(`/sessions/${sessionId}/files/content`, { path, content });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  createNode: async (sessionId: string, path: string, isFolder: boolean = false): Promise<void> => {
    try {
      await apiClient.post(`/sessions/${sessionId}/files`, { path, is_folder: isFolder });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  renameNode: async (sessionId: string, oldPath: string, newPath: string): Promise<void> => {
    try {
      await apiClient.patch(`/sessions/${sessionId}/files`, { old_path: oldPath, new_path: newPath });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  deleteNode: async (sessionId: string, path: string): Promise<void> => {
    try {
      await apiClient.delete(`/sessions/${sessionId}/files`, { params: { path } });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  getPreviewStatus: async (sessionId: string): Promise<PreviewStatus> => {
    try {
      const res = await apiClient.get(`/sessions/${sessionId}/preview`);
      return res.data;
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  }
};
