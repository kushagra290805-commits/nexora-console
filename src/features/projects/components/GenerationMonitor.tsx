import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Activity } from 'lucide-react';
import { useState, useEffect } from 'react';
import { eventBus } from '../../../events/eventBus';

interface GenerationMonitorProps {
  projectId: string;
}

export const GenerationMonitor = ({ projectId: _projectId }: GenerationMonitorProps) => {
  const [activePhase, setActivePhase] = useState<string>('Unscheduled / Idle');
  const [status, setStatus] = useState<'idle' | 'active' | 'failed'>('idle');

  useEffect(() => {
    const unsubscribeStarted = eventBus.on('GENERATION_STARTED', () => {
      setActivePhase('Phase 10U - Orchestrating Website Generation');
      setStatus('active');
    });
    const unsubscribeFailed = eventBus.on('GENERATION_FAILED', (payload: any) => {
      setActivePhase('Failed - ' + (payload.errors?.[0] || 'Execution Error'));
      setStatus('failed');
    });

    return () => {
      unsubscribeStarted();
      unsubscribeFailed();
    };
  }, []);

  return (
    <Card className="nx-gen-monitor">
      <div className="nx-gen-monitor-header nx-flex-between">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={20} className="nx-text-accent" />
          <h3 className="nx-pd-title">Website Generation Orchestrator</h3>
        </div>
        <Badge variant={status === 'active' ? 'default' : status === 'failed' ? 'danger' : 'outline'}>
          {status === 'active' ? 'Orchestrating' : status === 'failed' ? 'Failed' : 'Idle'}
        </Badge>
      </div>
      
      <div className="nx-gen-monitor-status" style={{ marginTop: '12px', marginBottom: '8px' }}>
        <span className="nx-gen-monitor-phase">
          Lifecycle Phase: <span className="nx-text-accent">{activePhase}</span>
        </span>
      </div>
      
      <div className="nx-gen-monitor-stats" style={{ marginTop: '16px' }}>
        <div className="nx-gen-monitor-stat">
          <p className="nx-gen-monitor-stat-label">Execution Status</p>
          <p className="nx-gen-monitor-stat-value">{status === 'idle' ? 'Unscheduled' : status.toUpperCase()}</p>
        </div>
        <div className="nx-gen-monitor-stat">
          <p className="nx-gen-monitor-stat-label">Generation Mode</p>
          <p className="nx-gen-monitor-stat-value">Interactive / Agentic</p>
        </div>
        <div className="nx-gen-monitor-stat">
          <p className="nx-gen-monitor-stat-label">Pipeline Health</p>
          <p className={`nx-gen-monitor-stat-value ${status === 'failed' ? 'nx-text-danger' : 'nx-text-success'}`}>
            {status === 'failed' ? 'Error' : 'Ready'}
          </p>
        </div>
      </div>
    </Card>
  );
};
