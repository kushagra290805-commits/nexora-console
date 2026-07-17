import { create } from 'zustand';
import type { WorkspaceState, WorkspaceRuntime, WorkspacePanel } from '../types/workspace';

interface WorkspaceStoreState {
  activeWorkspaceId: string | null;
  activeSessionId: string | null;
  activeProjectId: string | null;
  state: WorkspaceState | null;
  
  setActiveWorkspace: (id: string | null, sessionId?: string, projectId?: string) => void;
  updateState: (partial: Partial<WorkspaceState>) => void;
  updateRuntime: (partial: Partial<WorkspaceRuntime>) => void;
  updatePanel: (panelId: string, updates: Partial<WorkspacePanel>) => void;
  setActivePanel: (panelId: string | null) => void;
}

export const useWorkspaceStore = create<WorkspaceStoreState>((set) => ({
  activeWorkspaceId: null,
  activeSessionId: null,
  activeProjectId: null,
  state: null,
  
  setActiveWorkspace: (id, sessionId, projectId) => 
    set((prev) => ({ 
      activeWorkspaceId: id,
      activeSessionId: sessionId ?? prev.activeSessionId,
      activeProjectId: projectId ?? prev.activeProjectId
    })),
    
  updateState: (partial) => 
    set((prev) => ({ 
      state: prev.state ? { ...prev.state, ...partial } : null 
    })),
    
  updateRuntime: (partial) => 
    set((prev) => ({
      state: prev.state ? {
        ...prev.state,
        runtime: { ...prev.state.runtime, ...partial }
      } : null
    })),
    
  updatePanel: (panelId, updates) => 
    set((prev) => {
      if (!prev.state) return prev;
      const panels = prev.state.config.panels.map(p => 
        p.id === panelId ? { ...p, ...updates } : p
      );
      return {
        state: {
          ...prev.state,
          config: { ...prev.state.config, panels }
        }
      };
    }),
    
  setActivePanel: (panelId) => 
    set((prev) => ({
      state: prev.state ? {
        ...prev.state,
        runtime: { ...prev.state.runtime, activePanelId: panelId }
      } : null
    })),
}));
