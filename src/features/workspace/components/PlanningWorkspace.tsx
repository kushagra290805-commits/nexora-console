import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, CheckCircle, Circle, XCircle, Layout, Server, Compass, FileText } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { plannerRepository, type PlannerStatus } from '../../../repositories/plannerRepository';
import { executionRepository } from '../../../repositories/executionRepository';
import { useRuntimeEvents, type RuntimeHistoryStatus } from '../hooks/useRuntimeEvents';
import toast from 'react-hot-toast';
import { isCurrentArtifactApproved } from '../../../types/session';

interface PlanningWorkspaceProps {
  sessionId: string;
  initialBusinessName?: string;
  onReturnToIDE: () => void;
  onGenerationComplete?: () => void;
}

export const PlanningWorkspace: React.FC<PlanningWorkspaceProps> = ({
  sessionId,
  initialBusinessName,
  onReturnToIDE,
  onGenerationComplete,
}) => {
  const [statusState, setStatus] = useState<{sessionId: string; value: PlannerStatus} | null>(null);
  const status = statusState?.sessionId === sessionId ? statusState.value : null;
  const [isPlanning, setIsPlanning] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [isReconciling, setIsReconciling] = useState(false);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [executionNotice, setExecutionNotice] = useState<string | null>(null);
  const [latestEvent, setLatestEvent] = useState('');
  const [businessName, setBusinessName] = useState(initialBusinessName?.trim() || 'Nexora Client Corp');
  const [industry, setIndustry] = useState('Technology');
  const [requiredPages, setRequiredPages] = useState('Home, About, Services, Contact');
  const [features, setFeatures] = useState('Contact form, Responsive');
  const hydratedReqsRef = useRef(false);
  const statusSeqRef = useRef(0);
  const statusAbortRef = useRef<AbortController | null>(null);
  const executionSeqRef = useRef(0);
  const sessionRef = useRef<string | null>(sessionId);
  sessionRef.current = sessionId;
  const completionHandlersRef = useRef({ onGenerationComplete, onReturnToIDE });
  completionHandlersRef.current = { onGenerationComplete, onReturnToIDE };
  const isExecutingRef = useRef(false);
  const isReconcilingRef = useRef(false);
  const completedHandledRef = useRef(false);
  const [historyStatus, setHistoryStatus] = useState<RuntimeHistoryStatus | null>(null);
  const events = useRuntimeEvents(sessionId, setHistoryStatus);
  const invalidateExecution = useCallback(() => { ++executionSeqRef.current; }, []);
  const cancelStatus = useCallback(() => {
    ++statusSeqRef.current;
    statusAbortRef.current?.abort();
  }, []);

  useEffect(() => {
    isExecutingRef.current = isExecuting;
  }, [isExecuting]);

  useEffect(() => {
    isReconcilingRef.current = isReconciling;
  }, [isReconciling]);

  useEffect(() => {
    ++executionSeqRef.current;
    hydratedReqsRef.current = false;
    completedHandledRef.current = false;
    setStatus(null);
    setIsPlanning(false);
    setIsExecuting(false);
    setIsReconciling(false);
    setExecutionError(null);
    setExecutionNotice(null);
    setLatestEvent('');
    return invalidateExecution;
  }, [sessionId, invalidateExecution]);

  const isUnknownOutcomeError = (errOrMsg: any): boolean => {
    if (!errOrMsg) return false;
    if (typeof errOrMsg === 'string') {
      return /timed out|timeout|already running|network error|connection|econnreset|socket hang up/i.test(errOrMsg);
    }
    const httpStatus = errOrMsg?.response?.status;
    if (errOrMsg?.code === 'ECONNABORTED' || !errOrMsg?.response || [502, 503, 504].includes(httpStatus)) {
      return true;
    }
    const msg = String(errOrMsg?.message || errOrMsg?.response?.data?.error || '');
    return /timed out|timeout|already running|network error|connection|econnreset|socket hang up/i.test(msg);
  };

  const fetchStatus = useCallback(async () => {
    const seq = ++statusSeqRef.current;
    const targetSessionId = sessionId;
    statusAbortRef.current?.abort();
    const controller = new AbortController();
    statusAbortRef.current = controller;
    try {
      const res = await plannerRepository.getPlanStatus(sessionId, controller.signal);
      if (controller.signal.aborted || sessionRef.current !== targetSessionId || seq !== statusSeqRef.current) return;
      if (res.status !== 'not_found' && res.status !== 'error') {
        setStatus({sessionId: targetSessionId, value: res});
        if (res.requirements && !hydratedReqsRef.current) {
          hydratedReqsRef.current = true;
          if (res.requirements.business_name) setBusinessName(res.requirements.business_name);
          if (res.requirements.industry) setIndustry(res.requirements.industry);
          if (res.requirements.required_pages) setRequiredPages(res.requirements.required_pages);
          if (res.requirements.features) setFeatures(res.requirements.features);
        }
        if (res.status === 'validated' || res.status === 'completed' || res.status === 'failed') {
          setIsPlanning(false);
        }

        const serverCompleted = isCurrentArtifactApproved(res.review, res.activeVersionId) &&
          res.session_status === 'completed' && res.has_active_version === true;
        const serverExecuting =
          res.status === 'executing' ||
          res.session_status === 'generating' ||
          res.session_status === 'preparing';
        const serverFailed =
          res.status === 'failed' ||
          res.session_status === 'failed' || (!!res.review && res.review.decision !== 'accepted');

        if ((isExecutingRef.current || isReconcilingRef.current) && serverCompleted && !completedHandledRef.current) {
          completedHandledRef.current = true;
          isExecutingRef.current = false;
          isReconcilingRef.current = false;
          setIsExecuting(false);
          setIsReconciling(false);
          setExecutionError(null);
          setExecutionNotice(null);
          toast.success('Website generated successfully');
          (completionHandlersRef.current.onGenerationComplete ?? completionHandlersRef.current.onReturnToIDE)();
          return;
        }

        if (isReconcilingRef.current) {
          if (serverExecuting) {
            setLatestEvent('Generation is still running on the server...');
          } else if (serverFailed) {
            isReconcilingRef.current = false;
            setIsReconciling(false);
            setIsExecuting(false);
            setExecutionNotice(null);
            setExecutionError('Website generation failed on the server. You can safely retry.');
          } else if (res.session_status === 'completed' || res.status === 'completed') {
            isReconcilingRef.current = false;
            setIsReconciling(false);
            setIsExecuting(false);
            setExecutionNotice(null);
            setExecutionError('Current artifact Supervisor approval is unverified.');
          } else if (
            res.status === 'validated' &&
            res.session_status &&
            !['preparing', 'generating', 'completed'].includes(res.session_status)
          ) {
            isReconcilingRef.current = false;
            setIsReconciling(false);
            setIsExecuting(false);
            setExecutionNotice(null);
            setExecutionError('Generation request ended without confirmation, and the server is idle. You can safely retry.');
          }
        }
      }
    } catch (err) {
      if (controller.signal.aborted || sessionRef.current !== targetSessionId || seq !== statusSeqRef.current) return;
      console.error(err);
    }
  }, [sessionId]);

  // Poll for status while in planning mode
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => {
      clearInterval(interval);
      cancelStatus();
    };
  }, [fetchStatus, cancelStatus]);

  useEffect(() => {
    if (events.length > 0) {
      const latest = events[events.length - 1];
      if (latest.runtime_type === 'ai' && (latest.event_type.startsWith('planner.') || latest.event_type.startsWith('generation.'))) {
        setLatestEvent(latest.message);
      }
    }
  }, [events]);

  const handleStartPlanning = async () => {
    if (!businessName.trim()) {
      toast.error('Please enter a Business Name before starting planning');
      return;
    }
    setIsPlanning(true);
    setExecutionError(null);
    setExecutionNotice(null);
    setLatestEvent('Initializing planner orchestration...');
    
    const reqs = {
      business_name: businessName.trim(),
      industry: industry.trim() || 'General Business',
      required_pages: requiredPages.trim() || 'Home',
      features: features.trim() || 'Standard'
    };

    try {
      const res = await plannerRepository.startPlanning(sessionId, reqs);
      if (res.status === 'success') {
        hydratedReqsRef.current = true;
        toast.success('Project blueprint and execution plan ready');
        await fetchStatus();
        setIsPlanning(false);
      } else {
        const errMsg = res.error || 'Planner execution failed';
        setExecutionError(errMsg);
        toast.error('Failed to start planning: ' + errMsg);
        await fetchStatus();
        setIsPlanning(false);
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Planner execution failed';
      setExecutionError(errMsg);
      toast.error(errMsg);
      setIsPlanning(false);
    }
  };

  const enterOutcomeReconciliation = () => {
    isExecutingRef.current = false;
    isReconcilingRef.current = true;
    setIsExecuting(false);
    setIsReconciling(true);
    setExecutionError(null);
    setExecutionNotice(
      'Generation request timed out or was interrupted before confirmation. Checking server status before allowing retry...'
    );
    setLatestEvent('Reconciling generation status with server...');
    void fetchStatus();
  };

  const handleStartExecution = async () => {
    const seq = ++executionSeqRef.current;
    const targetSessionId = sessionId;
    completedHandledRef.current = false;
    isExecutingRef.current = true;
    isReconcilingRef.current = false;
    setIsExecuting(true);
    setIsReconciling(false);
    setExecutionError(null);
    setExecutionNotice(null);
    setLatestEvent('Running website generation pipeline...');
    try {
      const res = await executionRepository.startExecution(sessionId);
      if (sessionRef.current !== targetSessionId || seq !== executionSeqRef.current) return;
      if (res.status === 'success') {
        isExecutingRef.current = false;
        isReconcilingRef.current = true;
        setIsExecuting(false);
        setIsReconciling(true);
        setExecutionNotice('Verifying the current artifact review...');
        void fetchStatus();
      } else {
        const errMsg = res.error || 'Website generation failed';
        if (isUnknownOutcomeError(errMsg)) {
          enterOutcomeReconciliation();
        } else {
          isExecutingRef.current = false;
          setIsExecuting(false);
          setExecutionError(errMsg);
          toast.error('Failed to start execution: ' + errMsg);
        }
      }
    } catch (err: any) {
      if (sessionRef.current !== targetSessionId || seq !== executionSeqRef.current) return;
      if (isUnknownOutcomeError(err)) {
        enterOutcomeReconciliation();
      } else {
        const errMsg = err?.message || 'Website generation failed';
        isExecutingRef.current = false;
        setIsExecuting(false);
        setExecutionError(errMsg);
        toast.error(errMsg);
      }
    }
  };

  const isServerExecuting =
    status?.status === 'executing' ||
    status?.session_status === 'generating' ||
    status?.session_status === 'preparing';
  const isPlanReady = status?.status === 'validated' || status?.status === 'completed' || isServerExecuting;
  const isBusy = isPlanning || isExecuting || isReconciling || isServerExecuting;

  const getStatusIcon = (st: string) => {
    if (st === 'completed' || st === 'validated') return <CheckCircle size={16} className="nx-text-success" />;
    if (st === 'failed') return <XCircle size={16} className="nx-text-danger" />;
    if (st === 'running' || st === 'validating' || st === 'executing') return <Compass size={16} className="nx-text-primary nx-animate-spin" />;
    return <Circle size={16} className="nx-text-tertiary" />;
  };

  return (
    <div className="nx-planning-layout">
      {/* Reused Toolbar to give consistent feel */}
      <div className="nx-ide-topbar">
        <div className="nx-ide-topbar-left">
          <Layout size={16} className="nx-text-blue" />
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
            Autonomous Project Planning
          </span>
        </div>
        <Button variant="secondary" onClick={onReturnToIDE} size="sm" disabled={isExecuting || isReconciling || isServerExecuting}>
          Return to IDE
        </Button>
      </div>

      {historyStatus?.sessionId === sessionId && (historyStatus.limited || historyStatus.phase === 'error') && (
        <div role="status" style={{ padding: '6px 12px', fontSize: '11px', color: 'var(--text-secondary)' }}>{historyStatus.message}</div>
      )}
      <div className="nx-planning-body">
        {/* Left Side: Summary & Controls */}
        <div className="nx-planning-sidebar">
          <div style={{ padding: '20px', borderBottom: '1px solid var(--border)' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>Project Blueprinting</h2>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
              Define the core business brief. The Autonomous Planner will synthesize an Information Architecture and capability-driven Execution Plan.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '4px', letterSpacing: '0.03em' }}>Business Name</label>
                <input
                  className="nx-input"
                  style={{ fontSize: '12px', padding: '6px 10px', minHeight: '32px' }}
                  value={businessName}
                  onChange={e => setBusinessName(e.target.value)}
                  disabled={isBusy}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '4px', letterSpacing: '0.03em' }}>Industry</label>
                <input
                  className="nx-input"
                  style={{ fontSize: '12px', padding: '6px 10px', minHeight: '32px' }}
                  value={industry}
                  onChange={e => setIndustry(e.target.value)}
                  disabled={isBusy}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '4px', letterSpacing: '0.03em' }}>Required Pages</label>
                <input
                  className="nx-input"
                  style={{ fontSize: '12px', padding: '6px 10px', minHeight: '32px' }}
                  value={requiredPages}
                  onChange={e => setRequiredPages(e.target.value)}
                  disabled={isBusy}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '4px', letterSpacing: '0.03em' }}>Key Features</label>
                <textarea
                  className="nx-input"
                  rows={2}
                  style={{ fontSize: '12px', padding: '6px 10px', minHeight: '52px', lineHeight: 1.45, resize: 'vertical', fontFamily: 'inherit' }}
                  value={features}
                  onChange={e => setFeatures(e.target.value)}
                  disabled={isBusy}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Button 
                variant={isPlanReady ? 'secondary' : 'primary'} 
                onClick={handleStartPlanning} 
                disabled={isBusy}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Play size={14} />
                {isPlanning ? 'Planning...' : (isPlanReady ? 'Update Blueprint Plan' : 'Start Orchestration')}
              </Button>

              {isPlanReady && (
                <Button 
                  variant="primary" 
                  onClick={handleStartExecution} 
                  disabled={isBusy}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <Play size={14} />
                  {isReconciling
                    ? 'Reconciling Status...'
                    : (isExecuting || isServerExecuting ? 'Generating Website...' : 'Start Generation')}
                </Button>
              )}
            </div>

            {executionNotice && (
              <div style={{ marginTop: '12px', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-secondary)', fontSize: '12px' }}>
                {executionNotice}
              </div>
            )}

            {executionError && (
              <div style={{ marginTop: '12px', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--danger)', backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', fontSize: '12px' }}>
                {executionError}
              </div>
            )}
          </div>

          <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Server size={14} /> Runtime Event Stream
            </h3>
            
            <div style={{ backgroundColor: 'var(--bg-primary)', padding: '12px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', color: 'var(--text-primary)', minHeight: '96px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(isPlanning || isExecuting || isReconciling || isServerExecuting) && <div style={{ color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 500 }}>
                <Compass size={14} className="nx-animate-spin" /> {latestEvent || 'Waiting for events...'}
              </div>}
              {events.length === 0 && !isBusy ? (
                <div style={{ color: 'var(--text-tertiary)', fontSize: '11px' }}>Ready to orchestrate blueprint.</div>
              ) : (
                events.slice(-5).reverse().map((e, i) => (
                  <div key={i} style={{ color: 'var(--text-secondary)', borderLeft: '2px solid var(--accent)', paddingLeft: '10px', fontSize: '11.5px', lineHeight: 1.5, overflowWrap: 'anywhere', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {e.message
                      .split(/(?=\s(?:\/[a-z0-9_-]*:|Deterministic composition:|Section provenance:|Visual direction:))|(?<=\.)\s+/i)
                      .map((part) => part.trim())
                      .filter(Boolean)
                      .map((line, sIdx) => (
                        <div
                          key={sIdx}
                          style={{
                            color: sIdx === 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
                            fontFamily: line.startsWith('/') ? 'var(--font-mono)' : 'inherit',
                            fontSize: line.startsWith('/') ? '11px' : '11.5px',
                          }}
                        >
                          {line}
                        </div>
                      ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Graph / Output */}
        <div className="nx-planning-main">
          {!status ? (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)', padding: '32px' }}>
              <FileText size={40} style={{ margin: '0 auto 12px', opacity: 0.25 }} />
              <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>No execution plan generated yet</p>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Configure the project brief on the left and click Start Orchestration.</p>
            </div>
          ) : (
            <div style={{ maxWidth: '820px', margin: '0 auto', width: '100%' }}>
              
              <div style={{ marginBottom: '28px' }}>
                <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>Project Blueprint</h2>
                <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                  <div>
                    <strong style={{ display: 'block', fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>Information Architecture</strong>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5 }}>{status.blueprint?.information_architecture || 'Pending generation...'}</div>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>SEO Requirements</strong>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5 }}>{status.blueprint?.seo_requirements || 'Pending generation...'}</div>
                  </div>
                </div>
              </div>

              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>Execution Plan (DAG)</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {status.stages?.map((stage, sIdx) => (
                    <div key={sIdx} style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
                      <div style={{ padding: '10px 16px', backgroundColor: 'var(--surface-elevated)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {getStatusIcon(stage.status)} Stage {stage.sequence}: {stage.name}
                        </div>
                      </div>
                      <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {stage.tasks?.map((t: any, tIdx: number) => (
                          <div key={tIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 12px', backgroundColor: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                            <div style={{ marginTop: '2px' }}>{getStatusIcon(t.status)}</div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>{t.name}</span>
                                <span style={{ display: 'inline-block', padding: '1px 6px', backgroundColor: 'var(--bg-highlight)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '4px', fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
                                  {t.required_capability}
                                </span>
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{t.objective}</div>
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
