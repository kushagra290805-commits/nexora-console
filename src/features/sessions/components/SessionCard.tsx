import React from 'react';
import { Play, Square, ExternalLink, TerminalSquare, Cpu, Clock, Trash2, XCircle } from 'lucide-react';
import type { Session } from '../../../types/session';
import { SESSION_STATUS_LABELS, SESSION_STATUS_TAB_MAP } from '../../../types/session';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

interface SessionCardProps {
  session: Session;
  configurationWarning?: string;
  onResume: () => void;
  onPause: () => void;
  onTerminate: () => void;
  onDelete: () => void;
}

const HealthDot: React.FC<{ health?: string }> = ({ health }) => {
  const colorMap: Record<string, string> = {
    healthy:  'bg-success',
    degraded: 'bg-warning',
    failed:   'bg-danger',
    error:    'bg-danger',
    unknown:  'bg-secondary',
  };
  return (
    <span
      className={`nx-pulse-dot ${colorMap[health || 'unknown'] || 'bg-secondary'}`}
      title={`Runtime health: ${health || 'unknown'}`}
    />
  );
};

/**
 * Returns the CSS class for a lifecycle status badge.
 * Mapped from the UI tab group (active / idle / terminated).
 */
function getStatusClass(status: string, tabGroup: string): string {
  if (status === 'completed') return 'nx-chip-success';
  if (status === 'developer_review') return 'nx-chip-warning';
  switch (tabGroup) {
    case 'active':     return 'nx-chip-success';
    case 'idle':       return 'nx-chip-secondary';
    case 'terminated': return 'nx-chip-danger';
    default:           return 'nx-chip-secondary';
  }
}

export const SessionCard: React.FC<SessionCardProps> = ({
  session,
  configurationWarning,
  onResume,
  onPause,
  onTerminate,
  onDelete,
}) => {
  /**
   * "Active" means the runtime is currently running or busy.
   * This is determined by runtimeState, NOT by lifecycle status.
   */
  const isRuntimeActive = session.runtimeState === 'running' || session.runtimeState === 'busy';

  /**
   * "Terminated" means the session was cancelled or failed and should not offer runtime controls.
   * Completed sessions still allow starting/stopping the preview runtime for inspection and editing.
   */
  const tabGroup = SESSION_STATUS_TAB_MAP[session.status] ?? 'idle';
  const isTerminated = session.status === 'failed' || session.status === 'cancelled';

  const statusLabel = SESSION_STATUS_LABELS[session.status] ?? session.status;
  const statusClass = getStatusClass(session.status, tabGroup);

  const timeAgo = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    const diff = Date.now() - new Date(dateStr).getTime();
    if (diff < 60000)    return 'Just now';
    if (diff < 3600000)  return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  return (
    <div className="nx-session-card">
      <div className="nx-session-header">
        <div className="nx-session-title-area">
          <h3 className="nx-session-title">
            <span>{session.name}</span>
            {isRuntimeActive && (
              <span className="nx-text-success" title="Preview runtime is active" style={{ flexShrink: 0, marginTop: '2px' }}>
                <Cpu size={15} className="animate-pulse" />
              </span>
            )}
          </h3>
          <div className="nx-session-subtitle">
            <span>Session #{session.id}</span>
            <span>• Project #{session.projectId || 'N/A'}</span>
            {session.builderConfigurationName && (
              <span>• {session.builderConfigurationName}</span>
            )}
          </div>
        </div>
        <div className="nx-session-badges">
          <span className={`nx-chip ${statusClass}`} title={`Build lifecycle: ${statusLabel}`}>
            Build: {statusLabel}
          </span>
          <Badge variant="outline" title={`Preview server: ${session.runtimeState ?? 'stopped'}`}>
            <HealthDot health={session.runtimeHealth} />
            <span style={{ marginLeft: '5px' }}>Preview: {session.runtimeState ?? 'stopped'}</span>
          </Badge>
        </div>
      </div>

      <div className="nx-session-body">
        {configurationWarning && <p className="nx-text-secondary" role="note">Configuration metadata: {configurationWarning}</p>}
        <div className="nx-session-metrics">
          <div className="nx-session-metric">
            <span className="nx-session-metric-label">Created</span>
            <span className="nx-session-metric-value">
              {session.createdAt ? new Date(session.createdAt).toLocaleDateString() : 'N/A'}
            </span>
          </div>
          <div className="nx-session-metric">
            <span className="nx-session-metric-label">Last Activity</span>
            <span className="nx-session-metric-value">
              <Clock size={13} className="nx-text-tertiary" style={{ marginRight: '4px' }} />
              {timeAgo(session.lastActivity || session.updatedAt)}
            </span>
          </div>
        </div>

        {session.sessionUuid && (
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
            UUID: {session.sessionUuid.substring(0, 16)}…
          </div>
        )}
      </div>

      <div className="nx-session-footer">
        <div className="nx-session-actions">
          {/* Resume / Pause — controlled by runtimeState, not lifecycle status */}
          {!isTerminated && (
            isRuntimeActive ? (
              <Button variant="secondary" size="sm" onClick={onPause} title="Stop Runtime — keeps workspace files" aria-label="Stop Runtime — keeps workspace files">
                <Square size={14} className="nx-text-warning" /> Stop Runtime
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={onResume} title="Start preview server">
                <Play size={14} className="nx-text-success" /> Start Preview
              </Button>
            )
          )}

          {/* Logs — not yet implemented */}
          <Button variant="secondary" size="sm" title="View Logs (coming soon)" disabled>
            <TerminalSquare size={14} />
          </Button>

          {/* Open Workspace */}
          <Button
            variant="primary"
            size="sm"
            onClick={() => window.location.href = `/workspace/${session.id}`}
            title="Open workspace"
          >
            Workspace <ExternalLink size={14} style={{ marginLeft: '4px' }} />
          </Button>

          {/* Terminate lifecycle */}
          {!isTerminated && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onTerminate}
              title="Delete workspace and end session"
              aria-label="Delete workspace and end session"
              className="nx-text-danger"
            >
              <XCircle size={14} /> Delete workspace
            </Button>
          )}

          {/* Delete record */}
          <Button
            variant="secondary"
            size="sm"
            onClick={onDelete}
            title="Delete session"
            className="nx-text-danger"
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
};
