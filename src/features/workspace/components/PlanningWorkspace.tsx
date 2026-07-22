import React, { useState, useEffect } from 'react';
import { Play, CheckCircle, Circle, XCircle, Layout, Server, Compass, FileText } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { plannerRepository, type PlannerStatus } from '../../../repositories/plannerRepository';
import { executionRepository } from '../../../repositories/executionRepository';
import { useRuntimeEvents } from '../hooks/useRuntimeEvents';
import toast from 'react-hot-toast';

interface PlanningWorkspaceProps {
  sessionId: string;
  onReturnToIDE: () => void;
}

export const PlanningWorkspace: React.FC<PlanningWorkspaceProps> = ({ sessionId, onReturnToIDE }) => {
  const [status, setStatus] = useState<PlannerStatus | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [latestEvent, setLatestEvent] = useState('');
  const events = useRuntimeEvents(sessionId);

  // Poll for status while in planning mode
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    const fetchStatus = async () => {
      try {
        const res = await plannerRepository.getPlanStatus(sessionId);
        if (res.status !== 'not_found') {
          setStatus(res);
          if (res.status === 'completed' || res.status === 'failed') {
            setIsPlanning(false);
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchStatus();
    interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, [sessionId]);

  useEffect(() => {
    if (events.length > 0) {
      const latest = events[events.length - 1];
      if (latest.runtime_type === 'ai' && latest.event_type.startsWith('planner.')) {
        setLatestEvent(latest.message);
      }
    }
  }, [events]);

  const handleStartPlanning = async () => {
    setIsPlanning(true);
    setLatestEvent('Initializing planner orchestration...');
    
    // In a real flow, this comes from a wizard, but we mock standard requirements
    const reqs = {
      business_name: 'Nexora Client Corp',
      industry: 'Technology',
      required_pages: 'Home, About, Services, Contact',
      features: 'Contact form, Responsive'
    };

    try {
      const res = await plannerRepository.startPlanning(sessionId, reqs);
      if (res.status === 'success') {
        toast.success('Project planning started');
      } else {
        toast.error('Failed to start planning: ' + res.error);
        setIsPlanning(false);
      }
    } catch (err: any) {
      toast.error(err.message);
      setIsPlanning(false);
    }
  };

  const handleStartExecution = async () => {
    setIsExecuting(true);
    setLatestEvent('Initializing Execution Engine...');
    try {
      const res = await executionRepository.startExecution(sessionId);
      if (res.status === 'success') {
        toast.success('Website Generation started');
      } else {
        toast.error('Failed to start execution: ' + res.error);
        setIsExecuting(false);
      }
    } catch (err: any) {
      toast.error(err.message);
      setIsExecuting(false);
    }
  };

  const getStatusIcon = (st: string) => {
    if (st === 'completed' || st === 'validated') return <CheckCircle size={16} className="nx-text-success" />;
    if (st === 'failed') return <XCircle size={16} className="nx-text-danger" />;
    if (st === 'running' || st === 'validating') return <Compass size={16} className="nx-text-primary nx-animate-spin" />;
    return <Circle size={16} className="nx-text-tertiary" />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', backgroundColor: 'var(--bg-primary)' }}>
      {/* Reused Toolbar to give consistent feel */}
      <div style={{ height: '48px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', padding: '0 16px', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)', fontWeight: 600 }}>
          <Layout size={18} className="nx-text-primary" />
          Autonomous Project Planning
        </div>
        <Button variant="secondary" onClick={onReturnToIDE} size="sm">
          Return to IDE
        </Button>
      </div>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Left Side: Summary & Controls */}
        <div style={{ width: '350px', borderRight: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '24px', borderBottom: '1px solid var(--border-color)' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Project Blueprinting</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: 1.5 }}>
              The Autonomous Planner will analyze requirements, synthesize an Information Architecture, and construct a capability-driven Execution Plan.
            </p>

            <Button 
              variant="primary" 
              onClick={handleStartPlanning} 
              disabled={isPlanning || status?.status === 'completed' || status?.status === 'executing'}
              style={{ width: '100%', justifyContent: 'center', marginBottom: '12px' }}
            >
              <Play size={16} className="nx-mr-2" />
              {status?.status === 'completed' || status?.status === 'executing' ? 'Planning Complete' : (isPlanning ? 'Planning...' : 'Start Orchestration')}
            </Button>

            {status?.status === 'completed' && (
              <Button 
                variant="primary" 
                onClick={handleStartExecution} 
                disabled={isExecuting}
                style={{ width: '100%', justifyContent: 'center', backgroundColor: 'var(--color-success)' }}
              >
                <Play size={16} className="nx-mr-2" />
                {isExecuting ? 'Generating Website...' : 'Start Generation'}
              </Button>
            )}
          </div>

          <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Server size={16} /> Runtime Event Stream
            </h3>
            
            <div style={{ backgroundColor: 'var(--bg-primary)', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '12px', color: 'var(--text-primary)', minHeight: '100px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {isPlanning && <div style={{ color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Compass size={14} className="nx-animate-spin" /> {latestEvent || 'Waiting for events...'}
              </div>}
              {events.slice(-5).reverse().map((e, i) => (
                <div key={i} style={{ color: 'var(--text-secondary)', borderLeft: '2px solid var(--border-color)', paddingLeft: '8px' }}>
                  {e.message}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Graph / Output */}
        <div style={{ flex: 1, backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: '32px' }}>
          {!status ? (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <FileText size={48} style={{ margin: '0 auto 16px', opacity: 0.2 }} />
              <p>No execution plan generated yet.</p>
            </div>
          ) : (
            <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}>
              
              <div style={{ marginBottom: '32px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Project Blueprint</h2>
                <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ marginBottom: '12px' }}>
                    <strong style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '4px' }}>Information Architecture</strong>
                    <div style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{status.blueprint?.information_architecture || 'Pending generation...'}</div>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '4px' }}>SEO Requirements</strong>
                    <div style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{status.blueprint?.seo_requirements || 'Pending generation...'}</div>
                  </div>
                </div>
              </div>

              <div>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>Execution Plan (DAG)</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {status.stages?.map((stage, sIdx) => (
                    <div key={sIdx} style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
                      <div style={{ padding: '12px 16px', backgroundColor: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {getStatusIcon(stage.status)} Stage {stage.sequence}: {stage.name}
                        </div>
                      </div>
                      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {stage.tasks?.map((t: any, tIdx: number) => (
                          <div key={tIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '12px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                            {getStatusIcon(t.status)}
                            <div>
                              <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>{t.name}</div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{t.objective}</div>
                              <div style={{ display: 'inline-block', padding: '2px 6px', backgroundColor: 'var(--bg-highlight)', borderRadius: '4px', fontSize: '11px', color: 'var(--text-primary)', marginTop: '8px' }}>
                                Cap: {t.required_capability}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};
