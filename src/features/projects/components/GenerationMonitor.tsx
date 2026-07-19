import { Card } from '../../../components/ui/Card';
import { Progress } from '../../../components/ui/Progress';
import { Activity } from 'lucide-react';
import { useState, useEffect } from 'react';
import { eventBus } from '../../../events/eventBus';

interface GenerationMonitorProps {
  projectId: string;
}

export const GenerationMonitor = ({ projectId: _projectId }: GenerationMonitorProps) => {
  const [activePhase, setActivePhase] = useState<string>('Idle');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const unsubscribeStarted = eventBus.on('GENERATION_STARTED', () => {
      setActivePhase('Phase 10U - Orchestrating Website Generation');
      setProgress(10);
    });
    const unsubscribeFailed = eventBus.on('GENERATION_FAILED', (payload: any) => {
      setActivePhase('Failed - ' + (payload.errors?.[0] || 'Unknown Error'));
      setProgress(100);
    });

    return () => {
      unsubscribeStarted();
      unsubscribeFailed();
    };
  }, []);

  return (
    <Card className="nx-gen-monitor">
      <div className="nx-gen-monitor-header">
        <Activity size={20} className="nx-text-accent" />
        <h3 className="nx-pd-title">Website Generation Orchestrator</h3>
      </div>
      
      <div className="nx-gen-monitor-status">
        <span className="nx-gen-monitor-phase">
          Current Phase: <span className="nx-text-accent">{activePhase}</span>
        </span>
        <span className="nx-gen-monitor-pct">{progress}%</span>
      </div>
      
      <Progress 
        value={progress} 
        className="nx-gen-monitor-progress" 
        indicatorClassName={activePhase.includes('Failed') ? 'nx-bg-danger' : 'nx-bg-accent'} 
      />
      
      <div className="nx-gen-monitor-stats">
        <div className="nx-gen-monitor-stat">
          <p className="nx-gen-monitor-stat-label">Time Elapsed</p>
          <p className="nx-gen-monitor-stat-value">00:00:00</p>
        </div>
        <div className="nx-gen-monitor-stat">
          <p className="nx-gen-monitor-stat-label">Retries</p>
          <p className="nx-gen-monitor-stat-value">0</p>
        </div>
        <div className="nx-gen-monitor-stat">
          <p className="nx-gen-monitor-stat-label">Failures</p>
          <p className="nx-gen-monitor-stat-value nx-text-danger">0</p>
        </div>
      </div>
    </Card>
  );
};
