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
  /** Existing backend DTO's explicit project FK; never infer ownership from projectId text. */
  projectRecordId?: string | null;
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
  activeVersionId?: string | null;
  review?: {decision: 'accepted'|'rejected'|'failed'; reason: string; contract_valid: boolean; simulated?: boolean;
    applies_to_current_artifact?: boolean; canonical_version_id?: string; canonical_snapshot_hash?: string;
    artifact_review_state?: 'reviewed_accepted'|'reviewed_rejected'|'unevaluated'|null; artifact_identity?: string|null;
    reviewed_attempt?: number; findings_truncated?: boolean; historical_budget_marker?:boolean; last_reviewed_attempt?:number;
    findings_source?: 'supervisor'|'deterministic_validation'|'unavailable'|null;
    findings?: {requirement_code:string;page:string;section:string;correction:string;observed_result:string}[]} | null;
}

export const isCurrentReviewApplicable = (review: Session['review'], versionId: string | null | undefined): review is NonNullable<Session['review']> =>
  review?.applies_to_current_artifact === true && !!versionId && review.canonical_version_id === versionId &&
  /^[a-f0-9]{64}$/.test(review.canonical_snapshot_hash || '') && /^[a-f0-9]{64}$/.test(review.artifact_identity || '');

export const isCurrentArtifactApproved = (review: Session['review'], versionId: string | null | undefined): boolean =>
  isCurrentReviewApplicable(review, versionId) &&
  review.decision === 'accepted' && review.contract_valid === true && review.artifact_review_state === 'reviewed_accepted';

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
  /** Existing canonical metadata validation only; full readiness is not attested. */
  metadataValidation?: { status: 'valid' | 'invalid' | 'unknown'; reason?: string };
}

export const getConfigurationSelectionIssue = (configuration?: BuilderConfiguration): string | null => {
  if (!configuration) return 'Selected configuration is unavailable. Refresh configurations and choose explicitly.';
  if (configuration.metadataValidation?.status === 'valid') return null;
  if (configuration.metadataValidation?.status === 'invalid') {
    return `${configuration.metadataValidation.reason || 'Configuration metadata was rejected.'} Review it in Odoo or choose another configuration.`;
  }
  return 'Configuration metadata is unverified. Refresh configurations before choosing.';
};

export interface BuilderConfigurationListResponse {
  data: BuilderConfiguration[];
}

export interface CreateSessionPayload {
  name: string;
  projectId?: string;
  /** Required: must be a valid nexora.builder_configuration id */
  builderConfigurationId: string;
}
