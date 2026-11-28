import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Play, Pause, Trash2, Search, Info, AlertTriangle, XCircle, FileText } from 'lucide-react';
import { useWebSocketStore } from '../../../stores/webSocketStore';
import { Button } from '../../../components/ui/Button';

interface EventConsoleProps {
  sessionId: string;
}

export const EventConsole: React.FC<EventConsoleProps> = ({ sessionId }) => {
  const { connected, recentEvents, clearEvents } = useWebSocketStore();
  const [isPaused, setIsPaused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevEventsLength = useRef(0);

  const sessionEvents = useMemo(() => {
    const normalizeId = (value: unknown): string | null => {
      if (typeof value === 'number') {
        return Number.isSafeInteger(value) && value > 0 ? String(value) : null;
      }
      if (
        typeof value === 'string' &&
        value.length > 0 &&
        value[0] !== '0' &&
        !/[^0-9]/.test(value)
      ) {
        return value;
      }
      return null;
    };

    const activeId = typeof sessionId === 'string' ? normalizeId(sessionId) : null;
    if (activeId === null) return [];

    return recentEvents.filter(e => {
      const payload = e.payload;
      if (
        !payload ||
        typeof payload !== 'object' ||
        Array.isArray(payload) ||
        !Object.prototype.hasOwnProperty.call(payload, 'sessionId')
      ) {
        return false;
      }

      const eventId = normalizeId(payload.sessionId);
      if (eventId === null || eventId !== activeId) return false;

      return !Object.prototype.hasOwnProperty.call(payload, 'session_id') ||
        normalizeId(payload.session_id) === eventId;
    });
  }, [recentEvents, sessionId]);

  const filteredEvents = useMemo(() => {
    if (!searchQuery) return sessionEvents;
    const lowerQuery = searchQuery.toLowerCase();
    return sessionEvents.filter(e => {
      const msg = e.payload.message ? String(e.payload.message).toLowerCase() : '';
      const type = e.type.toLowerCase();
      return msg.includes(lowerQuery) || type.includes(lowerQuery);
    });
  }, [sessionEvents, searchQuery]);

  useEffect(() => {
    if (!isPaused && scrollRef.current && sessionEvents.length > prevEventsLength.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    prevEventsLength.current = sessionEvents.length;
  }, [sessionEvents, isPaused]);

  const getIconForType = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('crashed') || t.includes('error') || t.includes('failed')) return <XCircle size={12} className="text-danger" />;
    if (t.includes('warning') || t.includes('degraded')) return <AlertTriangle size={12} className="text-warning" />;
    if (t.startsWith('file.') || t.startsWith('folder.')) return <FileText size={12} className="text-primary" />;
    return <Info size={12} className="text-secondary" />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 8px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className={`nx-pulse-dot ${connected ? 'bg-success' : 'bg-danger'}`} title={connected ? 'Connected' : 'Disconnected'} />
          <div style={{ position: 'relative' }}>
            <Search size={12} style={{ position: 'absolute', left: 6, top: 6, color: 'var(--text-tertiary)' }} />
            <input 
              type="text" 
              placeholder="Filter events..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ padding: '2px 8px 2px 22px', fontSize: '12px', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '4px', color: 'var(--text-primary)' }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Button variant="ghost" size="sm" onClick={() => setIsPaused(!isPaused)} title={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"} style={{ padding: '4px', height: 'auto' }}>
            {isPaused ? <Play size={12} /> : <Pause size={12} />}
          </Button>
          <Button variant="ghost" size="sm" onClick={clearEvents} title="Clear console" style={{ padding: '4px', height: 'auto' }}>
            <Trash2 size={12} />
          </Button>
        </div>
      </div>
      
      <div className="nx-ide-terminal-content" ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
        {!connected && filteredEvents.length === 0 ? (
          <div style={{ color: 'var(--danger)', fontStyle: 'italic', fontSize: '12px' }}>Event stream disconnected. Waiting for reconnection...</div>
        ) : filteredEvents.length === 0 ? (
          <div style={{ color: 'var(--text-tertiary)', fontStyle: 'italic', fontSize: '12px' }}>Listening for runtime events...</div>
        ) : (
          filteredEvents.map((evt, idx) => (
            <div key={`${evt.timestamp}-${idx}`} className="nx-ide-log-row" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', padding: '2px 0', fontFamily: 'monospace', fontSize: '12px' }}>
              <span className="nx-ide-log-time" style={{ color: 'var(--text-tertiary)', minWidth: '70px' }}>{new Date(evt.timestamp).toLocaleTimeString()}</span>
              <span style={{ marginTop: '2px' }}>{getIconForType(evt.type)}</span>
              <span className="nx-ide-log-type" style={{ color: 'var(--text-secondary)' }}>[{evt.type}]</span>
              <span className="nx-ide-log-msg" style={{ color: 'var(--text-primary)', wordBreak: 'break-all' }}>{evt.payload.message ? String(evt.payload.message) : JSON.stringify(evt.payload)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
