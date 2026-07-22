/**
 * Canonical nexora.builder_session lifecycle statuses.
 * These match the Selection field defined in the Odoo model exactly.
 * Do NOT add values that do not exist in the Odoo model.
 */
export type SessionLifecycleStatus =
  | 'draft'
  | 'preparing'
  | 'generating'
  | 'ai_reviewing'
  | 'developer_review'
  | 'running'
  | 'testing'
  | 'qa'
  | 'client_review'
  | 'approved'
  | 'deploying'
  | 'completed'
  | 'failed'
  | 'cancelled';

/**
 * Canonical nexora.builder_session runtime_state values.
 * Treated as fully independent from SessionLifecycleStatus.
 */
export type SessionRuntimeState =
  | 'stopped'
  | 'starting'
  | 'running'
  | 'busy'
  | 'stopping'
  | 'error';

/**
 * UI tab grouping labels — these map multiple canonical statuses into
 * human-readable buckets for filtering only. They are never written to Odoo.
 */
export type SessionTabFilter = 'active' | 'idle' | 'terminated';

/**
 * Maps a canonical Odoo lifecycle status to a UI tab group.
 * Used for display and tab-level filtering only.
 */
export const SESSION_STATUS_TAB_MAP: Record<SessionLifecycleStatus, SessionTabFilter> = {
  draft:            'idle',
  approved:         'idle',
  preparing:        'active',
  generating:       'active',
  ai_reviewing:     'active',
  developer_review: 'active',
  running:          'active',
  testing:          'active',
  qa:               'active',
  client_review:    'active',
  deploying:        'active',
  completed:        'terminated',
  failed:           'terminated',
  cancelled:        'terminated',
};

/** Human-readable display labels for each canonical lifecycle status. */
export const SESSION_STATUS_LABELS: Record<SessionLifecycleStatus, string> = {
  draft:            'Draft',
  approved:         'Approved',
  preparing:        'Preparing',
  generating:       'Generating',
  ai_reviewing:     'AI Review',
  developer_review: 'Dev Review',
  running:          'Running',
  testing:          'Testing',
  qa:               'QA',
  client_review:    'Client Review',
  deploying:        'Deploying',
  completed:        'Completed',
  failed:           'Failed',
  cancelled:        'Cancelled',
};

export interface Session {
  id: string;
  name: string;
  /** Project name or identifier (stored as plain text in Odoo, not a FK) */
  projectId: string;
  sessionUuid?: string;
  startedAt: string;
  closedAt?: string;
  lastActivity?: string;
  createdAt: string;
  updatedAt: string;
  /** Canonical Odoo lifecycle status — never inferred from runtimeState */
  status: SessionLifecycleStatus;
  /** Canonical Odoo runtime_state — independent of lifecycle status */
  runtimeState: SessionRuntimeState;
  runtimeHealth?: 'healthy' | 'degraded' | 'failed' | 'unknown';
  lifecyclePhase?: string;
  builderConfigurationId?: string;
  builderConfigurationName?: string;
  notes?: string;
}

export interface SessionListResponse {
  data: Session[];
  total: number;
}

export interface BuilderConfiguration {
  id: string;
  name: string;
  configurationUuid: string;
  semanticVersion: string;
  status: 'draft' | 'locked' | 'archived';
  environment: 'development' | 'testing' | 'production';
  description: string;
}

export interface BuilderConfigurationListResponse {
  data: BuilderConfiguration[];
}

export interface CreateSessionPayload {
  name: string;
  projectId?: string;
  /** Required: must be a valid nexora.builder_configuration id */
  builderConfigurationId: string;
}
