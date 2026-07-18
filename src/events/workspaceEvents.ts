import { eventBus } from './eventBus';
import type { Session } from '../types/session';
import type { Workspace } from '../types/workspace';

export const WORKSPACE_EVENTS = {
  WORKSPACE_OPENED: 'workspace:opened',
  WORKSPACE_CLOSED: 'workspace:closed',
  WORKSPACE_RESTORED: 'workspace:restored',
  WORKSPACE_SYNCHRONIZED: 'workspace:synchronized',
  SESSION_CREATED: 'session:created',
  SESSION_RENAMED: 'session:renamed',
  SESSION_ARCHIVED: 'session:archived',
  SESSION_DELETED: 'session:deleted',
  SESSION_RESTORED: 'session:restored',
  PREVIEW_LAUNCHED: 'preview:launched',
} as const;

// Event Payload Types
export interface WorkspaceOpenedPayload { workspace: Workspace; }
export interface WorkspaceClosedPayload { workspaceId: string; }
export interface WorkspaceRestoredPayload { workspace: Workspace; }
export interface WorkspaceSynchronizedPayload { workspaceId: string; }
export interface SessionCreatedPayload { session: Session; }
export interface SessionRenamedPayload { session: Session; }
export interface SessionArchivedPayload { sessionId: string; }
export interface SessionDeletedPayload { sessionId: string; }
export interface SessionRestoredPayload { session: Session; }
export interface PreviewLaunchedPayload { url: string; }

// Typed Event Emitters
export const emitWorkspaceOpened = (payload: WorkspaceOpenedPayload) => eventBus.emit(WORKSPACE_EVENTS.WORKSPACE_OPENED, payload);
export const emitWorkspaceClosed = (payload: WorkspaceClosedPayload) => eventBus.emit(WORKSPACE_EVENTS.WORKSPACE_CLOSED, payload);
export const emitWorkspaceRestored = (payload: WorkspaceRestoredPayload) => eventBus.emit(WORKSPACE_EVENTS.WORKSPACE_RESTORED, payload);
export const emitWorkspaceSynchronized = (payload: WorkspaceSynchronizedPayload) => eventBus.emit(WORKSPACE_EVENTS.WORKSPACE_SYNCHRONIZED, payload);

export const emitSessionCreated = (payload: SessionCreatedPayload) => eventBus.emit(WORKSPACE_EVENTS.SESSION_CREATED, payload);
export const emitSessionRenamed = (payload: SessionRenamedPayload) => eventBus.emit(WORKSPACE_EVENTS.SESSION_RENAMED, payload);
export const emitSessionArchived = (payload: SessionArchivedPayload) => eventBus.emit(WORKSPACE_EVENTS.SESSION_ARCHIVED, payload);
export const emitSessionDeleted = (payload: SessionDeletedPayload) => eventBus.emit(WORKSPACE_EVENTS.SESSION_DELETED, payload);
export const emitSessionRestored = (payload: { sessionId: string }) => {
  eventBus.emit('SESSION_RESTORED', payload);
};

// --- Builder Session Events ---
export const emitArchitectureChanged = (payload: { architecture: any }) => {
  eventBus.emit('ARCHITECTURE_CHANGED', payload);
};

export const emitCapabilityResolved = (payload: { capabilities: string[] }) => {
  eventBus.emit('CAPABILITY_RESOLVED', payload);
};

export const emitNodeCreated = (payload: { nodeId: string }) => {
  eventBus.emit('NODE_CREATED', payload);
};

export const emitNodeDeleted = (payload: { nodeId: string }) => {
  eventBus.emit('NODE_DELETED', payload);
};

export const emitNodeUpdated = (payload: { nodeId: string }) => {
  eventBus.emit('NODE_UPDATED', payload);
};

export const emitSelectionChanged = (payload: { nodeId: string | null }) => {
  eventBus.emit('SELECTION_CHANGED', payload);
};

export const emitDocumentUpdated = (payload: { documentId: string }) => {
  eventBus.emit('DOCUMENT_UPDATED', payload);
};

export const emitWorkspaceChanged = (payload: { workspaceId: string }) => {
  eventBus.emit('WORKSPACE_CHANGED', payload);
};

// --- Phase 10F Interaction Events ---
export const emitDragStarted = (payload: { nodeIds: string[] }) => {
  eventBus.emit('DRAG_STARTED', payload);
};

export const emitDragEnded = (payload: { nodeIds: string[], dropTargetId: string | null }) => {
  eventBus.emit('DRAG_ENDED', payload);
};

export const emitResizeStarted = (payload: { nodeId: string }) => {
  eventBus.emit('RESIZE_STARTED', payload);
};

export const emitResizeEnded = (payload: { nodeId: string, newSize: any }) => {
  eventBus.emit('RESIZE_ENDED', payload);
};

export const emitClipboardChanged = (payload: { nodes: any[] }) => {
  eventBus.emit('CLIPBOARD_CHANGED', payload);
};

export const emitHistoryChanged = () => {
  eventBus.emit('HISTORY_CHANGED');
};

export const emitLayoutChanged = (payload: { documentId: string }) => {
  eventBus.emit('LAYOUT_CHANGED', payload);
};

export const emitNodeMoved = (payload: { nodeId: string, newParentId: string, index: number }) => {
  eventBus.emit('NODE_MOVED', payload);
};

export const emitNodeResized = (payload: { nodeId: string, dimensions: any }) => {
  eventBus.emit('NODE_RESIZED', payload);
};

export const emitPreviewLaunched = (payload: PreviewLaunchedPayload) => eventBus.emit(WORKSPACE_EVENTS.PREVIEW_LAUNCHED, payload);

// --- Phase 10H Preview Events ---
export const emitPreviewStarted = (payload: { id: string }) => eventBus.emit('PREVIEW_STARTED', payload);
export const emitPreviewStopped = (payload: { id: string }) => eventBus.emit('PREVIEW_STOPPED', payload);
export const emitPreviewRefreshing = (payload: { id: string }) => eventBus.emit('PREVIEW_REFRESHING', payload);
export const emitPreviewReady = (payload: { url?: string | null }) => eventBus.emit('PREVIEW_READY', payload);
export const emitPreviewFailed = (payload: { error?: string; errors?: string[] }) => eventBus.emit('PREVIEW_FAILED', payload);
export const emitPreviewReloaded = (payload: { url?: string | null }) => eventBus.emit('PREVIEW_RELOADED', payload);

// --- Phase 10I Version Control Events ---
export const emitRepositoryInitialized = (payload: { workspaceId: string }) => eventBus.emit('REPOSITORY_INITIALIZED', payload);
export const emitRepositoryStatusChanged = (payload: { workspaceId: string, isDirty: boolean }) => eventBus.emit('REPOSITORY_STATUS_CHANGED', payload);
export const emitCommitCreated = (payload: { workspaceId: string, commitId: string }) => eventBus.emit('COMMIT_CREATED', payload);
export const emitBranchChanged = (payload: { workspaceId: string, branchName: string }) => eventBus.emit('BRANCH_CHANGED', payload);
export const emitRepositoryRefreshed = (payload: { workspaceId: string }) => eventBus.emit('REPOSITORY_REFRESHED', payload);

export type WorkspaceEvent = 
  | { type: 'WorkspaceOpened'; payload: { id: string } }
  | { type: 'WorkspaceClosed'; payload: { id: string } }
  | { type: 'WorkspaceError'; payload: { error: string } }
  | { type: 'DocumentLoaded'; payload: { documentId: string } }
  | { type: 'DocumentSaved'; payload: { documentId: string } }
  | { type: 'SyncStarted'; payload: { workspaceId: string } }
  | { type: 'SyncCompleted'; payload: { workspaceId: string } }
  | { type: 'SyncFailed'; payload: { error: string } }
  | { type: 'SessionCreated'; payload: { sessionId: string } }
  | { type: 'SessionDeleted'; payload: { sessionId: string } }
  | { type: 'SessionRestored'; payload: { sessionId: string } }
  | { type: 'DragStarted'; payload: { nodeId: string } }
  | { type: 'DragEnded'; payload: { nodeId: string; targetId?: string } }
  | { type: 'ResizeStarted'; payload: { nodeId: string } }
  | { type: 'ResizeEnded'; payload: { nodeId: string; width: string; height: string } }
  | { type: 'ClipboardChanged'; payload: { count: number; mode: 'copy' | 'cut' | null } }
  | { type: 'HistoryChanged'; payload: { canUndo: boolean; canRedo: boolean } }
  | { type: 'NodeMoved'; payload: { nodeId: string; oldParent: string; newParent: string } }
  | { type: 'NodeResized'; payload: { nodeId: string } }
  | { type: 'ComponentSelected'; payload: { componentId: string } }
  | { type: 'PreviewStarted'; payload: { id: string } }
  | { type: 'PreviewStopped'; payload: { id: string } }
  | { type: 'PreviewRefreshing'; payload: { id: string } }
  | { type: 'PreviewReady'; payload: { url?: string } }
  | { type: 'PreviewFailed'; payload: { error?: string; errors?: string[] } }
  | { type: 'PreviewReloaded'; payload: { url?: string } }
  | { type: 'RepositoryInitialized'; payload: { workspaceId: string } }
  | { type: 'RepositoryStatusChanged'; payload: { workspaceId: string; isDirty: boolean } }
  | { type: 'CommitCreated'; payload: { workspaceId: string; commitId: string } }
  | { type: 'BranchChanged'; payload: { workspaceId: string; branchName: string } }
  | { type: 'RepositoryRefreshed'; payload: { workspaceId: string } };
