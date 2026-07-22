import React, { useState } from 'react';
import type { Session } from '../../../types/session';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Play, Pause, RotateCw, Square, Settings, Activity } from 'lucide-react';
import { sessionRepository } from '../../../repositories/sessionRepository';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

interface TopToolbarProps {
  session: Session;
  onGenerateWebsite?: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({ session, onGenerateWebsite }) => {
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();

  const handleAction = async (action: 'resume' | 'pause' | 'restart' | 'terminate') => {
    setLoading(true);
    const toastId = toast.loading(`${action}ing...`);
    try {
      if (action === 'resume') await sessionRepository.resumeSession(session.id);
      else if (action === 'pause') await sessionRepository.pauseSession(session.id);
      else if (action === 'restart') await sessionRepository.restartSession(session.id);
      else if (action === 'terminate') await sessionRepository.terminateSession(session.id);
      
      toast.success(`${action} successful`, { id: toastId });
      // Invalidate queries to refresh session state
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['session', session.id] });
    } catch (err: any) {
      toast.error(err.message || `Failed to ${action}`, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const isRunning = session.runtimeState === 'running';
  const isStopped = session.runtimeState === 'stopped' || session.runtimeState === 'error';

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <h2 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
          {session.name}
        </h2>
        <Badge variant="outline" className="text-xs">
          {session.builderConfigurationName || 'No Configuration'}
        </Badge>
        {session.projectId && (
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
            Project: {session.projectId}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '8px' }}>
          <Activity size={14} className={isRunning ? 'nx-text-success' : 'nx-text-tertiary'} />
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
            {session.runtimeState}
          </span>
        </div>
        
        <Button variant="ghost" size="sm" title="Builder Settings">
          <Settings size={16} />
        </Button>
        
        <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--border-color)', margin: '0 4px' }} />

        {onGenerateWebsite && (
          <Button variant="primary" size="sm" onClick={onGenerateWebsite} disabled={loading} title="Generate Website Plan">
            Generate Website
          </Button>
        )}
        
        <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--border-color)', margin: '0 4px' }} />

        {isStopped ? (
          <Button variant="secondary" size="sm" onClick={() => handleAction('resume')} disabled={loading} title="Run Runtime">
            <Play size={14} className="nx-mr-1" /> Run
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => handleAction('pause')} disabled={loading} title="Pause Runtime">
            <Pause size={14} className="nx-mr-1" /> Pause
          </Button>
        )}
        
        <Button variant="secondary" size="sm" onClick={() => handleAction('restart')} disabled={loading || isStopped} title="Restart Runtime">
          <RotateCw size={14} className={loading ? 'animate-spin' : ''} />
        </Button>
        
        <Button variant="secondary" size="sm" onClick={() => handleAction('terminate')} disabled={loading || isStopped} title="Stop Runtime">
          <Square size={14} className="text-danger" />
        </Button>
      </div>
    </>
  );
};
