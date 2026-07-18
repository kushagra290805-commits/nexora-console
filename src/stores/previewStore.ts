import { create } from 'zustand';
import type { PreviewLifecycleState } from '../preview/previewContext';

interface PreviewState {
  status: PreviewLifecycleState;
  framework: string;
  previewUrl: string;
  lastRefresh: string | null;
  lastBuild: string | null;
  logs: string[];
  
  setStatus: (status: PreviewLifecycleState) => void;
  setPreviewData: (framework: string, previewUrl: string) => void;
  addLog: (log: string) => void;
  clearLogs: () => void;
}

export const usePreviewStore = create<PreviewState>((set) => ({
  status: 'Idle',
  framework: '',
  previewUrl: '',
  lastRefresh: null,
  lastBuild: null,
  logs: [],

  setStatus: (status) => set({ status, lastRefresh: new Date().toISOString() }),
  setPreviewData: (framework, previewUrl) => set({ framework, previewUrl, lastBuild: new Date().toISOString() }),
  addLog: (log) => set((state) => ({ logs: [...state.logs, log] })),
  clearLogs: () => set({ logs: [] })
}));
