import React from 'react';
import { Play, Square, ExternalLink, TerminalSquare, Cpu, Clock, Activity, Trash2, XCircle } from 'lucide-react';
import type { Session } from '../../../types/session';
import { SESSION_STATUS_LABELS, SESSION_STATUS_TAB_MAP } from '../../../types/session';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

interface SessionCardProps {
  session: Session;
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
function getStatusClass(tabGroup: string): string {
  switch (tabGroup) {
    case 'active':     return 'nx-chip-success';
    case 'idle':       return 'nx-chip-secondary';
    case 'terminated': return 'nx-chip-danger';
    default:           return 'nx-chip-secondary';
  }
}

export const SessionCard: React.FC<SessionCardProps> = ({
  session,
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
   * "Terminated" means the session lifecycle has reached a terminal state.
   * Determined by lifecycle status, NOT runtime state.
   */
  const tabGroup = SESSION_STATUS_TAB_MAP[session.status] ?? 'idle';
  const isTerminated = tabGroup === 'terminated';

  const statusLabel = SESSION_STATUS_LABELS[session.status] ?? session.status;
  const statusClass = getStatusClass(tabGroup);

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
            {session.name}
            {isRuntimeActive && (
              <span className="nx-text-success" title="Runtime is active">
                <Cpu size={16} className="animate-pulse" />
              </span>
            )}
          </h3>
          <div className="nx-session-subtitle">
            <span>Project: {session.projectId || 'N/A'}</span>
            {session.builderConfigurationName && (
              <span style={{ marginLeft: '8px', opacity: 0.7 }}>
                • Config: {session.builderConfigurationName}
              </span>
            )}
            {session.lifecyclePhase && (
              <span style={{ marginLeft: '8px', opacity: 0.7 }}>• {session.lifecyclePhase}</span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <HealthDot health={session.runtimeHealth} />
            <span className={`nx-chip ${statusClass}`}>{statusLabel}</span>
          </div>
          <Badge variant="outline">
            Runtime: {session.runtimeState ?? 'stopped'}
          </Badge>
        </div>
      </div>

      <div className="nx-session-body">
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
          <div className="nx-session-metric">
            <span className="nx-session-metric-label">Runtime</span>
            <span className="nx-session-metric-value">
              <Activity
                size={13}
                className={isRuntimeActive ? 'nx-text-success' : 'nx-text-tertiary'}
                style={{ marginRight: '4px' }}
              />
              {session.runtimeState}
            </span>
          </div>
        </div>

        {session.sessionUuid && (
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '6px', fontFamily: 'monospace' }}>
            {session.sessionUuid.substring(0, 16)}...
          </div>
        )}
      </div>

      <div className="nx-session-footer">
        <div className="nx-session-actions">
          {/* Resume / Pause — controlled by runtimeState, not lifecycle status */}
          {!isTerminated && (
            isRuntimeActive ? (
              <Button variant="secondary" size="sm" onClick={onPause} title="Pause runtime">
                <Square size={14} className="nx-text-warning" /> Pause
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={onResume} title="Resume runtime">
                <Play size={14} className="nx-text-success" /> Resume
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
              title="Terminate session"
              className="nx-text-danger"
            >
              <XCircle size={14} />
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
