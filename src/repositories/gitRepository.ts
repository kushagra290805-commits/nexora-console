import { apiClient } from '../api/client';
import { WorkspaceError, mapErrorState } from './workspaceRepository';

export interface GitStatus {
  is_repo: boolean;
  files: { path: string; status: string }[];
}

export interface GitCommit {
  hash: string;
  author: string;
  timestamp: number;
  message: string;
}

export interface GitBranch {
  name: string;
  current: boolean;
}

export const gitRepository = {
  getStatus: async (sessionId: string): Promise<GitStatus> => {
    try {
      const res = await apiClient.get(`/sessions/${sessionId}/git/status`);
      return res.data;
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  initRepo: async (sessionId: string): Promise<void> => {
    try {
      await apiClient.post(`/sessions/${sessionId}/git/init`);
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  commit: async (sessionId: string, message: string, filesToStage?: string[]): Promise<void> => {
    try {
      await apiClient.post(`/sessions/${sessionId}/git/commit`, { message, files_to_stage: filesToStage });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  getHistory: async (sessionId: string): Promise<GitCommit[]> => {
    try {
      const res = await apiClient.get(`/sessions/${sessionId}/git/history`);
      return res.data;
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  getBranches: async (sessionId: string): Promise<GitBranch[]> => {
    try {
      const res = await apiClient.get(`/sessions/${sessionId}/git/branches`);
      return res.data;
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  createBranch: async (sessionId: string, name: string): Promise<void> => {
    try {
      await apiClient.post(`/sessions/${sessionId}/git/branches`, { name });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  checkoutBranch: async (sessionId: string, name: string): Promise<void> => {
    try {
      await apiClient.post(`/sessions/${sessionId}/git/checkout`, { name });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  deleteBranch: async (sessionId: string, name: string): Promise<void> => {
    try {
      await apiClient.delete(`/sessions/${sessionId}/git/branches/${name}`);
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  },

  restoreFile: async (sessionId: string, path: string): Promise<void> => {
    try {
      await apiClient.post(`/sessions/${sessionId}/git/restore`, { path });
    } catch (err: any) {
      throw new WorkspaceError(mapErrorState(err), err.response?.data?.detail || err.message);
    }
  }
};
