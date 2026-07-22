import React, { useMemo } from 'react';
import { useWebSocketStore } from '../../../stores/webSocketStore';
import { AlertTriangle, XCircle, CheckCircle } from 'lucide-react';

interface ProblemsPanelProps {
  sessionId: string;
}

export const ProblemsPanel: React.FC<ProblemsPanelProps> = ({ sessionId }) => {
  const { recentEvents } = useWebSocketStore();

  const problems = useMemo(() => {
    return recentEvents.filter(e => {
      // Filter for session
      if (e.payload && e.payload.session_id && String(e.payload.session_id) !== String(sessionId)) {
        return false;
      }
      
      const t = e.type.toLowerCase();
      // Keep errors and warnings
      return t.includes('error') || t.includes('failed') || t.includes('crashed') || t.includes('warning') || t.includes('degraded');
    });
  }, [recentEvents, sessionId]);

  const getIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('crashed') || t.includes('error') || t.includes('failed')) return <XCircle size={14} className="text-danger" />;
    return <AlertTriangle size={14} className="text-warning" />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflowY: 'auto', padding: '8px' }}>
      {problems.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-tertiary)' }}>
          <CheckCircle size={32} className="nx-mb-2 opacity-50" />
          <span style={{ fontSize: '12px' }}>No problems have been detected in this session.</span>
        </div>
      ) : (
        problems.map((evt, idx) => (
          <div key={`${evt.timestamp}-${idx}`} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '8px', borderBottom: '1px solid var(--border-color)' }}>
            <span style={{ marginTop: '2px' }}>{getIcon(evt.type)}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>{evt.type}</span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{evt.payload.message ? String(evt.payload.message) : JSON.stringify(evt.payload)}</span>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{new Date(evt.timestamp).toLocaleString()}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
