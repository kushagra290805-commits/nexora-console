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
export const emitSessionRestored = (payload: SessionRestoredPayload) => eventBus.emit(WORKSPACE_EVENTS.SESSION_RESTORED, payload);

export const emitPreviewLaunched = (payload: PreviewLaunchedPayload) => eventBus.emit(WORKSPACE_EVENTS.PREVIEW_LAUNCHED, payload);
