import React, { useState } from 'react';
import { Terminal, Play, Pause, Trash2 } from 'lucide-react';
import { useWebSocketStore } from '../../../stores/webSocketStore';
import { Button } from '../../../components/ui/Button';

interface EventTerminalProps {
  sessionId: string;
}

export const EventTerminal: React.FC<EventTerminalProps> = ({ sessionId }) => {
  const { connected, recentEvents, clearEvents } = useWebSocketStore();
  const [isPaused, setIsPaused] = useState(false);
  
  // Filter for events that might belong to this session, or show all if not session-specific yet
  // Assuming payload.session_id might be present from the backend
  const sessionEvents = recentEvents.filter(e => {
    // If backend doesn't send session_id yet, we just show all for the workspace feel
    if (!e.payload) return true;
    if (e.payload.session_id) return String(e.payload.session_id) === String(sessionId);
    return true; 
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="nx-ide-panel-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Terminal size={14} /> Runtime Event Stream
          <span className={`nx-pulse-dot ${connected ? 'bg-success' : 'bg-danger'}`} title={connected ? 'Connected' : 'Disconnected'} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Button variant="ghost" size="sm" onClick={() => setIsPaused(!isPaused)} title={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"} style={{ padding: '4px', height: 'auto' }}>
            {isPaused ? <Play size={12} /> : <Pause size={12} />}
          </Button>
          <Button variant="ghost" size="sm" onClick={clearEvents} title="Clear terminal" style={{ padding: '4px', height: 'auto' }}>
            <Trash2 size={12} />
          </Button>
        </div>
      </div>
      
      <div className="nx-ide-terminal-content">
        {!connected && sessionEvents.length === 0 ? (
          <div style={{ color: 'var(--danger)', fontStyle: 'italic' }}>Event stream disconnected. Waiting for reconnection...</div>
        ) : sessionEvents.length === 0 ? (
          <div style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>Listening for runtime events...</div>
        ) : (
          sessionEvents.map((evt, idx) => (
            <div key={`${evt.timestamp}-${idx}`} className="nx-ide-log-row">
              <span className="nx-ide-log-time">{new Date(evt.timestamp).toLocaleTimeString()}</span>
              <span className="nx-ide-log-type">[{evt.type}]</span>
              <span className="nx-ide-log-msg">{evt.payload.message ? String(evt.payload.message) : JSON.stringify(evt.payload)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
