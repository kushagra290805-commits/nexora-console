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

// --- Phase 10J Workspace Runtime Events ---
export const emitRuntimeStarted = (payload: { workspaceId: string, port: number }) => eventBus.emit('RUNTIME_STARTED', payload);
export const emitRuntimeStopped = (payload: { workspaceId: string }) => eventBus.emit('RUNTIME_STOPPED', payload);
export const emitRuntimeRestarted = (payload: { workspaceId: string }) => eventBus.emit('RUNTIME_RESTARTED', payload);
export const emitRuntimeFailed = (payload: { workspaceId: string, errors?: string[] }) => eventBus.emit('RUNTIME_FAILED', payload);
export const emitRuntimeHealthy = (payload: { workspaceId: string }) => eventBus.emit('RUNTIME_HEALTHY', payload);
export const emitRuntimeUnhealthy = (payload: { workspaceId: string, status: any }) => eventBus.emit('RUNTIME_UNHEALTHY', payload);

// --- Phase 10K AI Events ---
export const emitAIStarted = (payload: { taskId: string, agentId: string, provider: string }) => eventBus.emit('AI_STARTED', payload);
export const emitAICompleted = (payload: { taskId: string, usage: any }) => eventBus.emit('AI_COMPLETED', payload);
export const emitAIStreaming = (payload: { taskId: string, chunk: string }) => eventBus.emit('AI_STREAMING', payload);
export const emitAIFailed = (payload: { taskId: string, error?: string, errors?: string[] }) => eventBus.emit('AI_FAILED', payload);
export const emitAIProviderChanged = (payload: { provider: string }) => eventBus.emit('AI_PROVIDER_CHANGED', payload);
export const emitAIModelChanged = (payload: { modelId: string }) => eventBus.emit('AI_MODEL_CHANGED', payload);

// --- Phase 10L Tool Events ---
export const emitToolStarted = (payload: { executionId: string, toolId: string, source: string }) => eventBus.emit('TOOL_STARTED', payload);
export const emitToolCompleted = (payload: { executionId: string, toolId: string, result: any }) => eventBus.emit('TOOL_COMPLETED', payload);
export const emitToolFailed = (payload: { executionId: string, toolId: string, errors?: string[] }) => eventBus.emit('TOOL_FAILED', payload);
export const emitToolCancelled = (payload: { executionId: string }) => eventBus.emit('TOOL_CANCELLED', payload);
export const emitToolRetried = (payload: { executionId: string }) => eventBus.emit('TOOL_RETRIED', payload);

// --- Phase 10M IDE Events ---
export const emitIDEConnected = (payload: { providerId: string, sessionId: string }) => eventBus.emit('IDE_CONNECTED', payload);
export const emitIDEDisconnected = (payload: { providerId: string, sessionId: string }) => eventBus.emit('IDE_DISCONNECTED', payload);
export const emitIDESynchronizationFailed = (payload: { workspaceId: string, errors?: string[] }) => eventBus.emit('IDE_SYNCHRONIZATION_FAILED', payload);

// --- Phase 10N Intelligence Events ---
export const emitAnalysisStarted = (payload: { sessionId: string, workspaceId: string }) => eventBus.emit('ANALYSIS_STARTED', payload);
export const emitAnalysisCompleted = (payload: { sessionId: string, workspaceId: string }) => eventBus.emit('ANALYSIS_COMPLETED', payload);
export const emitAnalysisFailed = (payload: { sessionId: string, errors?: string[] }) => eventBus.emit('ANALYSIS_FAILED', payload);
export const emitRecommendationGenerated = (payload: { sessionId: string, recommendations: any }) => eventBus.emit('RECOMMENDATION_GENERATED', payload);
export const emitRecommendationAccepted = (payload: { sessionId: string, selection: string }) => eventBus.emit('RECOMMENDATION_ACCEPTED', payload);

// --- Phase 10O Brand Events ---
export const emitBrandGenerationStarted = (payload: { sessionId: string, workspaceId: string }) => eventBus.emit('BRAND_GENERATION_STARTED', payload);
export const emitBrandGenerated = (payload: { sessionId: string, response: any }) => eventBus.emit('BRAND_GENERATED', payload);
export const emitDesignTokensGenerated = (payload: { sessionId: string, tokens: any }) => eventBus.emit('DESIGN_TOKENS_GENERATED', payload);
export const emitBrandAccepted = (payload: { sessionId: string }) => eventBus.emit('BRAND_ACCEPTED', payload);
export const emitBrandGenerationFailed = (payload: { sessionId: string, errors?: string[] }) => eventBus.emit('BRAND_GENERATION_FAILED', payload);

// --- Phase 10P Asset Events ---
export const emitAssetPlanningStarted = (payload: { sessionId: string, workspaceId: string }) => eventBus.emit('ASSET_PLANNING_STARTED', payload);
export const emitAssetPlanningCompleted = (payload: { sessionId: string, plannedCount: number }) => eventBus.emit('ASSET_PLANNING_COMPLETED', payload);
export const emitAssetPlanningFailed = (payload: { sessionId: string, errors?: string[] }) => eventBus.emit('ASSET_PLANNING_FAILED', payload);

// --- Phase 10Q Media Events ---
export const emitMediaGenerationStarted = (payload: { sessionId: string, assetId: string }) => eventBus.emit('MEDIA_GENERATION_STARTED', payload);
export const emitMediaGenerated = (payload: { sessionId: string, response: any }) => eventBus.emit('MEDIA_GENERATED', payload);
export const emitMediaGenerationFailed = (payload: { sessionId: string, assetId: string, errors?: string[] }) => eventBus.emit('MEDIA_GENERATION_FAILED', payload);
export const emitMediaRegenerated = (payload: { sessionId: string, response: any }) => eventBus.emit('MEDIA_REGENERATED', payload);

// --- Phase 10R Composition Events ---
export const emitCompositionStarted = (payload: { sessionId: string, workspaceId: string }) => eventBus.emit('COMPOSITION_STARTED', payload);
export const emitCompositionCompleted = (payload: { sessionId: string, nodeCount: number }) => eventBus.emit('COMPOSITION_COMPLETED', payload);
export const emitAssemblyStarted = (payload: { sessionId: string, profile: string }) => eventBus.emit('ASSEMBLY_STARTED', payload);
export const emitAssemblyCompleted = (payload: { sessionId: string, manifestPath: string }) => eventBus.emit('ASSEMBLY_COMPLETED', payload);
export const emitAssemblyValidationFailed = (payload: { sessionId: string, errors: string[] }) => eventBus.emit('ASSEMBLY_VALIDATION_FAILED', payload);
export const emitExportCompleted = (payload: { sessionId: string, target: string }) => eventBus.emit('EXPORT_COMPLETED', payload);

// --- Phase 10S Infrastructure Events ---
export const emitInfrastructurePlanned = (payload: { sessionId: string, profileId: string }) => eventBus.emit('INFRASTRUCTURE_PLANNED', payload);
export const emitDeploymentPreparationStarted = (payload: { sessionId: string }) => eventBus.emit('DEPLOYMENT_PREPARATION_STARTED', payload);
export const emitDeploymentPackageCreated = (payload: { sessionId: string, packageId: string }) => eventBus.emit('DEPLOYMENT_PACKAGE_CREATED', payload);
export const emitDeploymentValidationCompleted = (payload: { sessionId: string, isValid: boolean }) => eventBus.emit('DEPLOYMENT_VALIDATION_COMPLETED', payload);
export const emitDeploymentFailed = (payload: { sessionId: string, errors: string[] }) => eventBus.emit('DEPLOYMENT_FAILED', payload);
export const emitCostEstimationCompleted = (payload: { sessionId: string, estimatedMonthlyCostUsd: number }) => eventBus.emit('COST_ESTIMATION_COMPLETED', payload);

// --- Phase 10T Business Knowledge Events ---
export const emitBusinessDiscoveryStarted = (payload: { sessionId: string, providers: string[] }) => eventBus.emit('BUSINESS_DISCOVERY_STARTED', payload);
export const emitBusinessDiscoveryCompleted = (payload: { sessionId: string }) => eventBus.emit('BUSINESS_DISCOVERY_COMPLETED', payload);
export const emitBusinessVerified = (payload: { sessionId: string }) => eventBus.emit('BUSINESS_VERIFIED', payload);
export const emitBusinessEnriched = (payload: { sessionId: string }) => eventBus.emit('BUSINESS_ENRICHED', payload);
export const emitImageAnalysisCompleted = (payload: { sessionId: string, assetCount: number }) => eventBus.emit('IMAGE_ANALYSIS_COMPLETED', payload);

// --- Phase 10U Orchestrator Events ---
export const emitGenerationStarted = (payload: { sessionId: string, projectId: string }) => eventBus.emit('GENERATION_STARTED', payload);
export const emitPhaseStarted = (payload: { sessionId: string, phaseId: string }) => eventBus.emit('PHASE_STARTED', payload);
export const emitPhaseCompleted = (payload: { sessionId: string, phaseId: string }) => eventBus.emit('PHASE_COMPLETED', payload);
export const emitGenerationProgress = (payload: { sessionId: string, progress: number }) => eventBus.emit('GENERATION_PROGRESS', payload);
export const emitGenerationCompleted = (payload: { sessionId: string, finalPackageId?: string }) => eventBus.emit('GENERATION_COMPLETED', payload);
export const emitGenerationFailed = (payload: { sessionId: string, errors: string[] }) => eventBus.emit('GENERATION_FAILED', payload);

// --- Phase 10V Collaboration Events ---
export const emitReviewStarted = (payload: { sessionId: string, reviewId: string }) => eventBus.emit('REVIEW_STARTED', payload);
export const emitCommentAdded = (payload: { sessionId: string, commentId: string }) => eventBus.emit('COMMENT_ADDED', payload);
export const emitReviewUpdated = (payload: { sessionId: string, reviewId: string }) => eventBus.emit('REVIEW_UPDATED', payload);
export const emitItemApproved = (payload: { sessionId: string, approvalId: string }) => eventBus.emit('ITEM_APPROVED', payload);
export const emitItemRejected = (payload: { sessionId: string, rejectionId: string }) => eventBus.emit('ITEM_REJECTED', payload);
export const emitChangesRequested = (payload: { sessionId: string, changeRequestId: string }) => eventBus.emit('CHANGES_REQUESTED', payload);
export const emitFileUploaded = (payload: { sessionId: string, assetId: string }) => eventBus.emit('FILE_UPLOADED', payload);
export const emitReviewCompleted = (payload: { sessionId: string, reviewId: string }) => eventBus.emit('REVIEW_COMPLETED', payload);

// --- Phase 10W Lifecycle Events ---
export const emitProjectStarted = (payload: { sessionId: string, projectId: string }) => eventBus.emit('PROJECT_STARTED', payload);
export const emitProjectStateChanged = (payload: { sessionId: string, projectId: string, previousState: string, newState: string }) => eventBus.emit('PROJECT_STATE_CHANGED', payload);
export const emitMilestoneCompleted = (payload: { sessionId: string, milestoneId: string }) => eventBus.emit('MILESTONE_COMPLETED', payload);
export const emitDeadlineApproaching = (payload: { sessionId: string, deadlineId: string }) => eventBus.emit('DEADLINE_APPROACHING', payload);
export const emitProjectArchived = (payload: { sessionId: string, projectId: string }) => eventBus.emit('PROJECT_ARCHIVED', payload);
export const emitProjectCancelled = (payload: { sessionId: string, projectId: string }) => eventBus.emit('PROJECT_CANCELLED', payload);

// --- Phase 10X Operations & Automation Events ---
export const emitAutomationTriggered = (payload: { sessionId: string, ruleId: string }) => eventBus.emit('AUTOMATION_TRIGGERED', payload);
export const emitAutomationCompleted = (payload: { sessionId: string, ruleId: string }) => eventBus.emit('AUTOMATION_COMPLETED', payload);
export const emitAutomationFailed = (payload: { sessionId: string, ruleId: string, errors: string[] }) => eventBus.emit('AUTOMATION_FAILED', payload);
export const emitActionExecuted = (payload: { sessionId: string, ruleId: string, actionType: string }) => eventBus.emit('ACTION_EXECUTED', payload);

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
  | { type: 'RepositoryRefreshed'; payload: { workspaceId: string } }
  
  // Phase 10J Workspace Runtime Events
  | { type: 'RuntimeStarted'; payload: { workspaceId: string; port: number } }
  | { type: 'RuntimeStopped'; payload: { workspaceId: string } }
  | { type: 'RuntimeRestarted'; payload: { workspaceId: string } }
  | { type: 'RuntimeFailed'; payload: { workspaceId: string; errors?: string[] } }
  | { type: 'RuntimeHealthy'; payload: { workspaceId: string } }
  | { type: 'RuntimeUnhealthy'; payload: { workspaceId: string; status: any } }
  
  // Phase 10K AI Events
  | { type: 'AIStarted'; payload: { taskId: string; agentId: string; provider: string } }
  | { type: 'AICompleted'; payload: { taskId: string; usage: any } }
  | { type: 'AIStreaming'; payload: { taskId: string; chunk: string } }
  | { type: 'AIFailed'; payload: { taskId: string; error?: string; errors?: string[] } }
  | { type: 'AIProviderChanged'; payload: { provider: string } }
  | { type: 'AIModelChanged'; payload: { modelId: string } }
  
  // Phase 10L Tool Events
  | { type: 'ToolStarted'; payload: { executionId: string; toolId: string; source: string } }
  | { type: 'ToolCompleted'; payload: { executionId: string; toolId: string; result: any } }
  | { type: 'ToolFailed'; payload: { executionId: string; toolId: string; errors?: string[] } }
  | { type: 'ToolCancelled'; payload: { executionId: string } }
  | { type: 'ToolRetried'; payload: { executionId: string } }
  
  // Phase 10M IDE Events
  | { type: 'IDEConnected'; payload: { providerId: string; sessionId: string } }
  | { type: 'IDEDisconnected'; payload: { providerId: string; sessionId: string } }
  | { type: 'WorkspaceSynchronized'; payload: { workspaceId: string; timestamp: number } }
  | { type: 'IDESynchronizationFailed'; payload: { workspaceId: string; errors?: string[] } }
  
  // Phase 10N Intelligence Events
  | { type: 'AnalysisStarted'; payload: { sessionId: string; workspaceId: string } }
  | { type: 'AnalysisCompleted'; payload: { sessionId: string; workspaceId: string } }
  | { type: 'AnalysisFailed'; payload: { sessionId: string; errors?: string[] } }
  | { type: 'RecommendationGenerated'; payload: { sessionId: string; recommendations: any } }
  | { type: 'RecommendationAccepted'; payload: { sessionId: string; selection: string } }
  
  // Phase 10O Brand Events
  | { type: 'BrandGenerationStarted'; payload: { sessionId: string; workspaceId: string } }
  | { type: 'BrandGenerated'; payload: { sessionId: string; response: any } }
  | { type: 'DesignTokensGenerated'; payload: { sessionId: string; tokens: any } }
  | { type: 'BrandAccepted'; payload: { sessionId: string } }
  | { type: 'BrandGenerationFailed'; payload: { sessionId: string; errors?: string[] } }
  
  // Phase 10P Asset Events
  | { type: 'AssetPlanningStarted'; payload: { sessionId: string; workspaceId: string } }
  | { type: 'AssetPlanningCompleted'; payload: { sessionId: string; plannedCount: number } }
  | { type: 'AssetPlanningFailed'; payload: { sessionId: string; errors?: string[] } }
  
  // Phase 10Q Media Events
  | { type: 'MediaGenerationStarted'; payload: { sessionId: string; assetId: string } }
  | { type: 'MediaGenerated'; payload: { sessionId: string; response: any } }
  | { type: 'MediaGenerationFailed'; payload: { sessionId: string; assetId: string; errors?: string[] } }
  | { type: 'MediaRegenerated'; payload: { sessionId: string; response: any } }
  
  // Phase 10R Composition Events
  | { type: 'CompositionStarted'; payload: { sessionId: string; workspaceId: string } }
  | { type: 'CompositionCompleted'; payload: { sessionId: string; nodeCount: number } }
  | { type: 'AssemblyStarted'; payload: { sessionId: string; profile: string } }
  | { type: 'AssemblyCompleted'; payload: { sessionId: string; manifestPath: string } }
  | { type: 'AssemblyValidationFailed'; payload: { sessionId: string; errors: string[] } }
  | { type: 'ExportCompleted'; payload: { sessionId: string; target: string } }
  
  // Phase 10S Infrastructure Events
  | { type: 'InfrastructurePlanned'; payload: { sessionId: string; profileId: string } }
  | { type: 'DeploymentPreparationStarted'; payload: { sessionId: string } }
  | { type: 'DeploymentPackageCreated'; payload: { sessionId: string; packageId: string } }
  | { type: 'DeploymentValidationCompleted'; payload: { sessionId: string; isValid: boolean } }
  | { type: 'DeploymentFailed'; payload: { sessionId: string; errors: string[] } }
  | { type: 'CostEstimationCompleted'; payload: { sessionId: string; estimatedMonthlyCostUsd: number } }
  
  // Phase 10T Business Knowledge Events
  | { type: 'BusinessDiscoveryStarted'; payload: { sessionId: string; providers: string[] } }
  | { type: 'BusinessDiscoveryCompleted'; payload: { sessionId: string } }
  | { type: 'BusinessVerified'; payload: { sessionId: string } }
  | { type: 'BusinessEnriched'; payload: { sessionId: string } }
  | { type: 'ImageAnalysisCompleted'; payload: { sessionId: string; assetCount: number } }

  // Phase 10U Orchestrator Events
  | { type: 'GenerationStarted'; payload: { sessionId: string; projectId: string } }
  | { type: 'PhaseStarted'; payload: { sessionId: string; phaseId: string } }
  | { type: 'PhaseCompleted'; payload: { sessionId: string; phaseId: string } }
  | { type: 'GenerationProgress'; payload: { sessionId: string; progress: number } }
  | { type: 'GenerationCompleted'; payload: { sessionId: string; finalPackageId?: string } }
  | { type: 'GenerationFailed'; payload: { sessionId: string; errors: string[] } }
  
  // Phase 10V Collaboration Events
  | { type: 'ReviewStarted'; payload: { sessionId: string; reviewId: string } }
  | { type: 'CommentAdded'; payload: { sessionId: string; commentId: string } }
  | { type: 'ReviewUpdated'; payload: { sessionId: string; reviewId: string } }
  | { type: 'ItemApproved'; payload: { sessionId: string; approvalId: string } }
  | { type: 'ItemRejected'; payload: { sessionId: string; rejectionId: string } }
  | { type: 'ChangesRequested'; payload: { sessionId: string; changeRequestId: string } }
  | { type: 'FileUploaded'; payload: { sessionId: string; assetId: string } }
  | { type: 'ReviewCompleted'; payload: { sessionId: string; reviewId: string } }
  
  // Phase 10W Lifecycle Events
  | { type: 'ProjectStarted'; payload: { sessionId: string; projectId: string } }
  | { type: 'ProjectStateChanged'; payload: { sessionId: string; projectId: string; previousState: string; newState: string } }
  | { type: 'MilestoneCompleted'; payload: { sessionId: string; milestoneId: string } }
  | { type: 'DeadlineApproaching'; payload: { sessionId: string; deadlineId: string } }
  | { type: 'ProjectArchived'; payload: { sessionId: string; projectId: string } }
  | { type: 'ProjectCancelled'; payload: { sessionId: string; projectId: string } }
  
  // Phase 10X Operations & Automation Events
  | { type: 'AutomationTriggered'; payload: { sessionId: string; ruleId: string } }
  | { type: 'AutomationCompleted'; payload: { sessionId: string; ruleId: string } }
  | { type: 'AutomationFailed'; payload: { sessionId: string; ruleId: string; errors: string[] } }
  | { type: 'ActionExecuted'; payload: { sessionId: string; ruleId: string; actionType: string } };
