import React from 'react';
import { Play, Square, ExternalLink, TerminalSquare, Cpu, Clock, Activity, Trash2, XCircle } from 'lucide-react';
import type { Session } from '../../../types/session';
import { StatusChip } from '../../../components/ui/StatusChip';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

interface SessionCardProps {
  session: Session;
  onResume: () => void;
  onPause: () => void;
  onTerminate: () => void;
  onDelete: () => void;
  // Legacy compat
  onUpdate?: (updates: Partial<Session>) => void;
}

const HealthDot: React.FC<{ health?: string }> = ({ health }) => {
  const colorMap: Record<string, string> = {
    healthy: 'bg-success',
    degraded: 'bg-warning',
    error: 'bg-danger',
    unknown: 'bg-secondary',
  };
  return (
    <span
      className={`nx-pulse-dot ${colorMap[health || 'unknown'] || 'bg-secondary'}`}
      title={`Runtime: ${health || 'unknown'}`}
    />
  );
};

export const SessionCard: React.FC<SessionCardProps> = ({
  session,
  onResume,
  onPause,
  onTerminate,
  onDelete,
}) => {
  const isActive = session.status === 'active';
  const isTerminated = session.status === 'terminated' || session.status === 'archived';

  const timeAgo = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    const diff = Date.now() - new Date(dateStr).getTime();
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  return (
    <div className="nx-session-card">
      <div className="nx-session-header">
        <div className="nx-session-title-area">
          <h3 className="nx-session-title">
            {session.name}
            {isActive && (
              <span className="nx-text-success" title="Session is active">
                <Cpu size={16} className="animate-pulse" />
              </span>
            )}
          </h3>
          <div className="nx-session-subtitle">
            <span>Project: {session.projectId || 'N/A'}</span>
            {session.lifecyclePhase && (
              <span style={{ marginLeft: '8px', opacity: 0.7 }}>• {session.lifecyclePhase}</span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <HealthDot health={session.runtimeHealth} />
            <StatusChip status={session.status} />
          </div>
          <Badge variant="outline">{session.environment || session.lifecyclePhase || 'local'}</Badge>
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
              <Activity size={13} className={isActive ? 'nx-text-success' : 'nx-text-tertiary'} style={{ marginRight: '4px' }} />
              {session.runtimeState || (isActive ? 'running' : 'stopped')}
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
          {/* Resume / Pause */}
          {!isTerminated && (
            isActive ? (
              <Button variant="secondary" size="sm" onClick={onPause} title="Pause session">
                <Square size={14} className="nx-text-warning" /> Pause
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={onResume} title="Resume session">
                <Play size={14} className="nx-text-success" /> Resume
              </Button>
            )
          )}

          {/* Logs */}
          <Button variant="secondary" size="sm" title="View Logs" disabled>
            <TerminalSquare size={14} />
          </Button>

          {/* Open Workspace */}
          <Button variant="primary" size="sm" disabled title="Open workspace in IDE">
            Workspace <ExternalLink size={14} style={{ marginLeft: '4px' }} />
          </Button>

          {/* Terminate */}
          {!isTerminated && (
            <Button variant="secondary" size="sm" onClick={onTerminate} title="Terminate session" className="nx-text-danger">
              <XCircle size={14} />
            </Button>
          )}

          {/* Delete */}
          <Button variant="secondary" size="sm" onClick={onDelete} title="Delete session" className="nx-text-danger">
            <Trash2 size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
};
