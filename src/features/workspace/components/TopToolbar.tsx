import React, { useState } from 'react';
import type { Session } from '../../../types/session';
import { isCurrentArtifactApproved, isCurrentReviewApplicable } from '../../../types/session';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Play, Pause, RotateCw, Square, Settings, Activity, ArrowLeft, Undo, Redo } from 'lucide-react';
import { sessionRepository } from '../../../repositories/sessionRepository';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';

interface TopToolbarProps {
  session: Session;
  onGenerateWebsite?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  historyLoading?: boolean;
  reviewPending?: boolean;
  viewMode?: 'visual' | 'code';
  onViewModeChange?: (mode: 'visual' | 'code') => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({ 
  session, 
  onGenerateWebsite,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  historyLoading = false,
  reviewPending = false,
  viewMode = 'visual',
  onViewModeChange
}) => {
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (session.runtimeState === 'running' || session.runtimeState === 'stopped' || session.runtimeState === 'error') {
      setPendingAction(null);
    }
  }, [session.runtimeState]);

  const handleAction = async (action: 'resume' | 'pause' | 'restart') => {
    setPendingAction(action);
    try {
      if (action === 'resume') await sessionRepository.resumeSession(session.id);
      else if (action === 'pause') {
        const result = await sessionRepository.pauseSession(session.id);
        if (result.status === 'failed') {
          toast.error('Stop request encountered an error. Runtime state is unverified.');
        } else {
          toast('Stop outcome is unverified. Runtime state is unverified.', { icon: '⚠️' });
        }
      }
      else if (action === 'restart') await sessionRepository.restartSession(session.id);
      
      // Invalidate queries to refresh session state immediately
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['session', session.id] });
    } catch (err: any) {
      toast.error(action === 'pause'
        ? 'Stop outcome is unverified because the request failed or its reply is unavailable.'
        : err.message || `Failed to ${action}`);
      setPendingAction(null);
    }
  };

  const isTransitioning = pendingAction !== null || session.runtimeState === 'starting' || session.runtimeState === 'stopping';

  const isRunning = session.runtimeState === 'running';
  const isStopped = session.runtimeState === 'stopped' || session.runtimeState === 'error';
  const currentReview = !reviewPending && isCurrentReviewApplicable(session.review, session.activeVersionId) &&
    (session.review.decision !== 'accepted' || isCurrentArtifactApproved(session.review, session.activeVersionId)) ? session.review : null;

  return (
    <>
      <div className="nx-ide-topbar-left">
        <Button variant="ghost" size="sm" onClick={() => navigate(ROUTES.PRIVATE.SESSIONS)} title="Back to Sessions" aria-label="Back to Sessions">
          <ArrowLeft size={15} /> Back
        </Button>
        <div className="nx-ide-divider" />
        <h2 className="nx-ide-session-title" title={session.name}>
          {session.name}
        </h2>
        <Badge variant="outline">
          {session.builderConfigurationName || 'No Configuration'}
        </Badge>
        <span role="status" aria-label="Supervisor review status" style={{fontSize:'11px', maxWidth:260}}>
          {currentReview?.simulated ? 'SIMULATED — ' : ''}
          {isCurrentArtifactApproved(currentReview, session.activeVersionId)
            ? 'Supervisor approved the stored generation snapshot. This status does not verify current workspace files.' : currentReview ? `Review not approved: ${currentReview.reason}` : 'Supervisor approval unverified'}
        </span>
          {currentReview?.artifact_review_state && <details aria-label="Supervisor review diagnostics" style={{fontSize:11,maxWidth:300}}>
            <summary>Review details</summary>
            <div>{currentReview.artifact_review_state} · reviewed attempt {currentReview.reviewed_attempt || 0}</div>
            {currentReview.findings_source && <div>Diagnostic source: {currentReview.findings_source}</div>}
            {currentReview.historical_budget_marker && <div>Historical budget marker: this materialization was unevaluated. The previous evaluation was attempt {currentReview.last_reviewed_attempt}.</div>}
            <ul>{currentReview.findings?.map((finding,index)=><li key={index}>
              {finding.requirement_code} · {finding.page || 'site'} / {finding.section}: {finding.observed_result}. {finding.correction}
            </li>)}</ul>
            {currentReview.findings_truncated && <div>Additional findings omitted by the diagnostic size limit.</div>}
          </details>}
        {session.projectId && (
          <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
            Project #{session.projectId}
          </span>
        )}
      </div>

      <div className="nx-ide-topbar-right">
        {onViewModeChange && (
          <div className="nx-ide-mode-switch" role="group" aria-label="Workspace mode">
            <button
              type="button"
              className={`nx-ide-mode-btn ${viewMode === 'visual' ? 'is-active' : ''}`}
              onClick={() => onViewModeChange('visual')}
              aria-pressed={viewMode === 'visual'}
            >
              Visual
            </button>
            <button
              type="button"
              className={`nx-ide-mode-btn ${viewMode === 'code' ? 'is-active' : ''}`}
              onClick={() => onViewModeChange('code')}
              aria-pressed={viewMode === 'code'}
            >
              Code
            </button>
          </div>
        )}

        <div className="nx-ide-runtime-pill" title={`Runtime state: ${session.runtimeState}`}>
          <Activity size={12} className={isRunning ? 'nx-text-success' : 'nx-text-tertiary'} />
          <span>{session.runtimeState}</span>
        </div>

        {(session.status === 'generating' || session.status === 'preparing') && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', backgroundColor: 'var(--bg-highlight)', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(59, 130, 246, 0.25)' }}>
            <Activity size={12} className="animate-pulse" />
            <span style={{ fontSize: '11px', fontWeight: 500, textTransform: 'capitalize' }}>{session.status} Workspace...</span>
          </div>
        )}

        <div className="nx-ide-divider" />

        {onUndo && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onUndo}
            disabled={historyLoading || !canUndo}
            title={canUndo ? "Undo last change" : "Undo (Unavailable)"}
            aria-label="Undo last change"
          >
            <Undo size={14} className={historyLoading ? 'nx-text-tertiary' : ''} />
          </Button>
        )}
        {onRedo && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRedo}
            disabled={historyLoading || !canRedo}
            title={canRedo ? "Redo change" : "Redo (Unavailable)"}
            aria-label="Redo change"
          >
            <Redo size={14} className={historyLoading ? 'nx-text-tertiary' : ''} />
          </Button>
        )}

        <div className="nx-ide-divider" />

        {isStopped ? (
          <Button variant="secondary" size="sm" onClick={() => handleAction('resume')} disabled={isTransitioning} title="Run Runtime" aria-label="Run Runtime">
            <Play size={13} className="nx-text-success" /> {pendingAction === 'resume' ? 'Starting...' : 'Run'}
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => handleAction('pause')} disabled={isTransitioning} title="Pause Runtime" aria-label="Pause Runtime">
            <Pause size={13} className="nx-text-warning" /> {pendingAction === 'pause' ? 'Pausing...' : 'Pause'}
          </Button>
        )}
        
        <Button variant="secondary" size="sm" onClick={() => handleAction('restart')} disabled={isTransitioning || isStopped} title="Restart Runtime" aria-label="Restart Runtime">
          <RotateCw size={13} className={isTransitioning && pendingAction === 'restart' ? 'animate-spin' : ''} />
          {pendingAction === 'restart' ? <span style={{ marginLeft: '4px', fontSize: '11px' }}>Restarting...</span> : null}
        </Button>
        
        <Button variant="secondary" size="sm" onClick={() => handleAction('pause')} disabled={isTransitioning || isStopped} title="Stop Runtime" aria-label="Stop Runtime">
          <Square size={13} className="nx-text-danger" />
        </Button>

        <Button variant="ghost" size="sm" title="Builder Settings" aria-label="Builder Settings" onClick={() => navigate(ROUTES.PRIVATE.SETTINGS)}>
          <Settings size={15} />
        </Button>

        {onGenerateWebsite && (
          <>
            <div className="nx-ide-divider" />
            <Button variant="primary" size="sm" onClick={onGenerateWebsite} disabled={isTransitioning} title="Open Autonomous Website Planner">
              Generate Website
            </Button>
          </>
        )}
      </div>
    </>
  );
};

