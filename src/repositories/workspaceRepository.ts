import { apiClient } from '../api/client';

export type WorkspaceState = 'AVAILABLE' | 'FEATURE_UNAVAILABLE' | 'NOT_FOUND' | 'NETWORK_ERROR' | 'PERMISSION_DENIED' | 'SAVE_REAUTH_REQUIRED';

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

export interface ThemeColors {
  primary?: string;
  secondary?: string;
  accent?: string;
  background?: string;
  surface?: string;
  foreground?: string;
  border?: string;
  muted?: string;
  card?: string;
  primary_foreground?: string;
  [key: string]: string | undefined;
}

export interface ThemeTokens {
  palette_family?: string;
  colors?: ThemeColors;
  font_heading?: string;
  font_body?: string;
  font_pair?: string;
  density?: 'compact' | 'standard' | 'airy';
  corner_style?: 'sharp' | 'soft' | 'rounded';
  depth_level?: 'flat' | 'subtle' | 'elevated';
  [key: string]: any;
}

export interface WorkspaceComposition {
  uuid: string;
  version_uuid: string;
  version_number: number;
  component_tree_data: any;
  layout_data: any;
  theme_data?: ThemeTokens;
  can_undo?: boolean;
  can_redo?: boolean;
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

/**
 * Produce a user-safe message from an axios/Error. Only short backend validation
 * strings (4xx) are surfaced; 5xx, network and unstructured failures get generic text.
 */
export const extractErrorMessage = (err: any, fallback: string): string => {
  const status = err?.response?.status;
  if (!err?.response) {
    return err instanceof Error && err.name !== 'AxiosError' && err.message && err.message.length <= 200 && !/\n|Traceback/.test(err.message)
      ? err.message
      : `${fallback}: could not reach the server.`;
  }
  if (status >= 500) return `${fallback}: the server could not process the request.`;
  const detail = err.response?.data?.detail;
  let msg = '';
  if (typeof detail === 'string') msg = detail;
  else if (Array.isArray(detail)) {
    msg = detail.map((d: any) => (typeof d?.msg === 'string' ? d.msg : '')).filter(Boolean).join('; ');
  }
  if (!msg || /Traceback/.test(msg)) return fallback;
  return msg.length > 300 ? msg.slice(0, 300) + '…' : msg;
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
      if (err.response?.status === 428 && err.response.data?.detail?.code === 'SAVE_REAUTH_REQUIRED') {
        throw new WorkspaceError('SAVE_REAUTH_REQUIRED', 'Sign in again to save. Your draft stays open.');
      }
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

  getPreviewStatus: async (sessionId: string, signal?: AbortSignal): Promise<PreviewStatus> => {
    try {
      const res = await apiClient.get(`/sessions/${sessionId}/preview`, {
        signal,
        ...(signal ? { headers: { 'X-Suppress-Toast': 'true' } } : {}),
      });
      return res.data;
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  getComposition: async (sessionId: string): Promise<WorkspaceComposition> => {
    try {
      const res = await apiClient.get(`/sessions/${sessionId}/composition`);
      return res.data?.data || res.data;
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  mutateComposition: async (sessionId: string, instanceId: string, property: string, value: string): Promise<void> => {
    try {
      await apiClient.post(`/sessions/${sessionId}/composition/mutate`, {
        instance_id: instanceId,
        property,
        value
      }, {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), extractErrorMessage(err, 'Mutation failed'));
    }
  },

  mutateThemeToken: async (sessionId: string, property: string, value: string): Promise<void> => {
    return workspaceRepository.mutateComposition(sessionId, 'theme', property, value);
  },

  undoComposition: async (sessionId: string): Promise<void> => {
    try {
      const res = await apiClient.post(`/sessions/${sessionId}/composition/undo`, undefined, {
        headers: { 'X-Suppress-Toast': 'true' }
      });
      if (res.data?.error) throw new Error(String(res.data.error));
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), extractErrorMessage(err, 'Undo failed'));
    }
  },

  redoComposition: async (sessionId: string): Promise<void> => {
    try {
      const res = await apiClient.post(`/sessions/${sessionId}/composition/redo`, undefined, {
        headers: { 'X-Suppress-Toast': 'true' }
      });
      if (res.data?.error) throw new Error(String(res.data.error));
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), extractErrorMessage(err, 'Redo failed'));
    }
  }
};
