export type WorkspaceStatus = 'initializing' | 'ready' | 'syncing' | 'error' | 'disconnected';

export interface WorkspacePreview {
  url: string | null;
  status: 'offline' | 'building' | 'live';
}

export interface WorkspaceEvent {
  id: string;
  type: 'file_change' | 'build_progress' | 'error' | 'ide_sync';
  payload: Record<string, unknown>;
  timestamp: string;
}

export interface WorkspaceNotification {
  id: string;
  level: 'info' | 'warning' | 'error';
  message: string;
  read: boolean;
}

export interface WorkspaceProgress {
  active: boolean;
  message: string;
  percent: number;
}

export interface WorkspacePanel {
  id: string;
  isVisible: boolean;
  isExpanded: boolean;
  position: 'left' | 'right' | 'bottom' | 'main';
}

export interface WorkspaceConfiguration {
  projectId: string;
  sessionId: string;
  panels: WorkspacePanel[];
}

export interface WorkspaceRuntime {
  preview: WorkspacePreview;
  progress: WorkspaceProgress;
  hasUnsavedChanges: boolean;
  activePanelId: string | null;
}

export interface WorkspaceState {
  status: WorkspaceStatus;
  config: WorkspaceConfiguration;
  runtime: WorkspaceRuntime;
}

export interface Workspace {
  id: string;
  state: WorkspaceState;
}
