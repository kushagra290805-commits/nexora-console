import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState, useRef } from 'react';
import type { Session } from '../../../types/session';
import { ExternalLink, RefreshCw, LayoutTemplate, Monitor, Tablet, Smartphone } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { workspaceRepository, type PreviewStatus } from '../../../repositories/workspaceRepository';
import { useBuilderStore } from '../../../stores/builderStore';
import toast from 'react-hot-toast';

const VIEWPORTS = [
  { mode: 'desktop', label: 'Desktop', title: 'Desktop, fluid width', Icon: Monitor },
  { mode: 'tablet', label: 'Tablet', title: 'Tablet, 768px', Icon: Tablet },
  { mode: 'mobile', label: 'Mobile', title: 'Mobile, 375px', Icon: Smartphone },
] as const;

type PreviewScope = { sessionId: string };
type PreviewRequest = { scope: PreviewScope; controller: AbortController };
type PreviewState = {
  scope: PreviewScope;
  data: PreviewStatus | null;
  loading: boolean;
  error: string | null;
};

interface PreviewPanelProps {
  session: Session;
  refreshTrigger?: number;
  onMutationSuccess?: (opId?: number) => void;
  onMutationStart?: () => number;
  onMutationError?: (err?: any, opId?: number) => void;
  isMutating?: boolean;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({ 
  session, 
  refreshTrigger = 0, 
  onMutationSuccess,
  onMutationStart,
  onMutationError,
  isMutating = false
}) => {
  // A -> B -> A is a new ownership scope, even when the identifier is reused.
  const scope = useMemo<PreviewScope>(() => ({ sessionId: session.id }), [session.id]);
  const [previewState, setPreviewState] = useState<PreviewState>({ scope, data: null, loading: true, error: null });
  const currentScopeRef = useRef<PreviewScope | null>(null);
  const activeRequestRef = useRef<PreviewRequest | null>(null);
  // Gate during render, before effects run: never paint the preceding session's iframe.
  const preview = previewState.scope === scope ? previewState.data : null;
  const loading = previewState.scope !== scope || previewState.loading;
  const error = previewState.scope === scope ? previewState.error : null;
  const [viewportMode, setViewportMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const setSelectedNodes = useBuilderStore(state => state.setSelectedNodes);
  const selectedNodeIds = useBuilderStore(state => state.selectedNodeIds);
  const selectedInstanceId = selectedNodeIds.length > 0 ? selectedNodeIds[0] : null;
  const setHoveredNode = useBuilderStore(state => state.setHoveredNode);
  const viewportModeRef = useRef(viewportMode);
  const isMutatingRef = useRef(isMutating);
  viewportModeRef.current = viewportMode;
  isMutatingRef.current = isMutating;

  const cancelRequest = useCallback((owner: PreviewScope) => {
    const request = activeRequestRef.current;
    if (request?.scope === owner) {
      activeRequestRef.current = null;
      request.controller.abort();
    }
  }, []);

  useLayoutEffect(() => {
    currentScopeRef.current = scope;
    return () => {
      if (currentScopeRef.current === scope) currentScopeRef.current = null;
      cancelRequest(scope);
    };
  }, [scope, cancelRequest]);

  const fetchPreview = useCallback(async () => {
    if (currentScopeRef.current !== scope) return;
    cancelRequest(scope);
    const request: PreviewRequest = { scope, controller: new AbortController() };
    activeRequestRef.current = request;
    const isCurrent = () => currentScopeRef.current === scope &&
      activeRequestRef.current === request && !request.controller.signal.aborted;
    setPreviewState(previous => ({
      scope, data: previous.scope === scope ? previous.data : null, loading: true, error: null,
    }));
    try {
      const data = await workspaceRepository.getPreviewStatus(scope.sessionId, request.controller.signal);
      if (isCurrent()) setPreviewState({ scope, data, loading: false, error: null });
    } catch {
      if (isCurrent()) setPreviewState({
        scope, data: null, loading: false,
        error: 'Preview status could not be loaded. Refresh to try again.',
      });
    }
  }, [scope, cancelRequest]);

  useEffect(() => {
    fetchPreview();
    
    // Poll preview status while session is running to get the URL dynamically
    let interval: ReturnType<typeof setInterval> | null = null;
    if (session.runtimeState === 'running' || session.runtimeState === 'starting') {
      interval = setInterval(fetchPreview, 5000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
      cancelRequest(scope);
    };
  }, [fetchPreview, session.runtimeState, scope, cancelRequest]);

  const isCurrentFrame = useCallback((frame: HTMLIFrameElement | null): frame is HTMLIFrameElement =>
    currentScopeRef.current === scope && frame !== null && iframeRef.current === frame,
  [scope]);

  // Phase 50B: Listen for selection events from the iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // 1. Verify event source is our iframe
      const frame = iframeRef.current;
      if (!isCurrentFrame(frame) || event.source !== frame.contentWindow) {
        return;
      }
      
      // 2. Validate expected origin
      if (preview?.previewUrl) {
        try {
          const expectedOrigin = new URL(preview.previewUrl).origin;
          if (event.origin !== expectedOrigin) return;
        } catch {
          return;
        }
      } else {
        return;
      }
      
      // 3. Validate message shape
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      
      // 4. Extract validated instanceId and dispatch based on type
      if (data.type === 'ELEMENT_SELECTED') {
        if (typeof data.instanceId === 'string' && data.instanceId.startsWith('inst_')) {
          setSelectedNodes([data.instanceId]);
        }
      } else if (data.type === 'ELEMENT_HOVERED') {
        if (data.instanceId === null || (typeof data.instanceId === 'string' && data.instanceId.startsWith('inst_'))) {
          setHoveredNode(data.instanceId);
        }
      } else if (data.type === 'ELEMENT_RESIZED') {
        if (typeof data.instanceId === 'string' && data.instanceId.startsWith('inst_') && typeof data.width === 'number') {
           // Resizing in tablet/mobile would persist a desktop max_width token from a
           // simulated viewport width; only the desktop viewport maps to real tokens.
           if (viewportModeRef.current !== 'desktop') {
             toast('Switch to Desktop view to resize sections');
             return;
           }
           // Drop resizes while another operation is in flight (avoids overlapping writes).
           if (isMutatingRef.current) return;
           const mapWidthToToken = (w: number, containerW: number) => {
              if (containerW && w >= containerW * 0.95) return 'full';
              if (w < 900) return 'narrow';
              if (w < 1180) return 'standard';
              if (w < 1440) return 'wide';
              return 'full';
           };
           const newWidth = mapWidthToToken(data.width, data.containerWidth || 0);
           // Trigger canonical mutation
           const opId = onMutationStart?.();
           workspaceRepository.mutateComposition(session.id.toString(), data.instanceId, 'max_width', newWidth)
             .then(() => {
                if (!isCurrentFrame(frame)) return;
                try { onMutationSuccess?.(opId); } catch (cbErr) { console.error('onMutationSuccess failed', cbErr); }
             })
             .catch(err => {
                if (!isCurrentFrame(frame)) return;
                try { onMutationError?.(err, opId); } catch (cbErr) { console.error('onMutationError failed', cbErr); }
                console.error("Resize mutation failed", err);
                toast.error(err?.message || 'Resize failed');
                // The iframe was visually resized; reload to match canonical server state.
                try { frame.contentWindow?.location.reload(); } catch { /* cross-origin */ }
             });
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [preview?.previewUrl, setSelectedNodes, setHoveredNode, onMutationStart, onMutationSuccess, onMutationError, session.id, isCurrentFrame]);

  // Phase 50B: Synchronize selection outbound to the iframe
  const syncSelectionToIframe = useCallback((frame = iframeRef.current) => {
    if (!isCurrentFrame(frame) || !frame.contentWindow || !preview?.previewUrl) return;
    try {
      const expectedOrigin = new URL(preview.previewUrl).origin;
      frame.contentWindow.postMessage({
        type: 'SET_SELECTION',
        instanceId: selectedInstanceId
      }, expectedOrigin);
    } catch (e) {
      console.warn("Failed to parse preview URL for postMessage origin", e);
    }
  }, [isCurrentFrame, preview?.previewUrl, selectedInstanceId]);

  useEffect(() => {
    syncSelectionToIframe();
  }, [syncSelectionToIframe]);

  const handleIframeLoad = (event: React.SyntheticEvent<HTMLIFrameElement>) => {
    if (!isCurrentFrame(event.currentTarget)) return;
    setHoveredNode(null);
    syncSelectionToIframe(event.currentTarget);
  };

  const reloadIframe = useCallback(() => {
    if (currentScopeRef.current !== scope) return;
    void fetchPreview();
    const frame = iframeRef.current;
    if (isCurrentFrame(frame)) {
      try {
        frame.contentWindow?.location.reload();
      } catch {
        if (preview?.previewUrl) {
          frame.src = preview.previewUrl;
        }
      }
    }
  }, [scope, fetchPreview, isCurrentFrame, preview?.previewUrl]);

  const lastRefreshTriggerRef = useRef(0);
  useEffect(() => {
    if (lastRefreshTriggerRef.current === refreshTrigger) return;
    lastRefreshTriggerRef.current = refreshTrigger;
    if (refreshTrigger > 0) {
      reloadIframe();
    }
  }, [refreshTrigger, reloadIframe]);

  const isRunning = session.runtimeState === 'running' || preview?.status === 'running' || Boolean(preview?.previewUrl);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="nx-ide-panel-header nx-preview-header" style={{ justifyContent: 'space-between', padding: '6px 12px', gap: '8px', flexWrap: 'wrap', textTransform: 'none', letterSpacing: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <LayoutTemplate size={14} className="nx-text-secondary" /> 
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>Live Preview</span>
          {isMutating && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--accent)', fontWeight: 500 }}>
              <RefreshCw size={11} className="animate-spin" /> Syncing...
            </span>
          )}
        </div>

        {/* Viewport switcher controls */}
        <div className="nx-preview-viewport-group" role="group" aria-label="Preview viewport">
          {VIEWPORTS.map(({ mode, label, title, Icon }) => (
            <button
              key={mode}
              type="button"
              className={`nx-preview-viewport-btn${viewportMode === mode ? ' is-active' : ''}`}
              title={title}
              aria-label={title}
              aria-pressed={viewportMode === mode}
              onClick={() => setViewportMode(mode)}
            >
              <Icon size={12} aria-hidden="true" />
              <span className="nx-preview-viewport-label">{label}</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Button variant="ghost" size="sm" onClick={reloadIframe} disabled={!isRunning} title="Refresh Preview" aria-label="Refresh Preview" style={{ padding: '4px 6px', height: '26px' }}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            disabled={!preview?.previewUrl} 
            title="Open in new tab"
            aria-label="Open in new tab"
            style={{ padding: '4px 6px', height: '26px' }}
            onClick={() => {
              if (preview?.previewUrl) {
                window.open(preview.previewUrl, '_blank');
              }
            }}
          >
            <ExternalLink size={13} />
          </Button>
        </div>
      </div>
      
      <div style={{ 
        flex: 1, 
        position: 'relative', 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: viewportMode === 'desktop' ? 'var(--bg-primary)' : 'var(--bg-tertiary)',
        overflow: 'hidden',
        padding: viewportMode === 'desktop' ? 0 : '16px'
      }}>
        {/* Mutation Loading Overlay */}
        {isMutating && (
          <div style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            backgroundColor: 'var(--surface-elevated)',
            border: '1px solid var(--border-secondary)',
            borderRadius: '6px',
            padding: '6px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: 'var(--shadow-md)',
            fontSize: '12px',
            fontWeight: 500,
            color: 'var(--text-primary)',
            zIndex: 20,
            pointerEvents: 'none'
          }}>
            <RefreshCw size={12} className="animate-spin" style={{ color: 'var(--primary)' }} />
            <span>Updating preview...</span>
          </div>
        )}

        {error ? (
          <div role="alert" className="nx-empty-state" style={{ padding: '24px', textAlign: 'center' }}>
            <p>{error}</p>
            <Button variant="secondary" size="sm" onClick={() => void fetchPreview()} disabled={loading}>
              Retry Preview
            </Button>
          </div>
        ) : loading && !preview ? (
          <div role="status" style={{ padding: '24px' }}>Loading preview status…</div>
        ) : !isRunning ? (
          <div className="nx-empty-state" style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)', padding: '24px' }}>
            <LayoutTemplate size={36} className="nx-text-tertiary nx-mb-4" style={{ opacity: 0.45 }} />
            <h3 className="nx-empty-title" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>Preview Unavailable</h3>
            <p className="nx-empty-desc" style={{ fontSize: '12px', maxWidth: '300px' }}>
              The preview server is currently {session.runtimeState}. Start the runtime to view live changes.
            </p>
          </div>
        ) : preview?.health === 'degraded' || preview?.health === 'failed' ? (
          <div className="nx-empty-state" style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)', padding: '24px' }}>
            <Badge variant="danger" className="nx-mb-2">Preview Error</Badge>
            <span className="nx-text-secondary" style={{ fontSize: '12px', textAlign: 'center', maxWidth: '320px' }}>
              The preview runtime is unhealthy. Check the Event Console for more details.
            </span>
          </div>
        ) : preview?.previewUrl ? (
          <div style={{
            width: viewportMode === 'desktop' ? '100%' : viewportMode === 'tablet' ? '768px' : '375px',
            maxWidth: '100%',
            height: '100%',
            boxShadow: viewportMode === 'desktop' ? 'none' : 'var(--shadow-lg)',
            borderRadius: viewportMode === 'desktop' ? 0 : '8px',
            border: viewportMode === 'desktop' ? 'none' : '1px solid var(--border-secondary)',
            overflow: 'hidden',
            backgroundColor: '#ffffff',
            transition: 'width 180ms ease-in-out',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <iframe 
              key={`${scope.sessionId}:${preview.previewUrl}`}
              ref={iframeRef}
              src={preview.previewUrl} 
              title={`Preview (${VIEWPORTS.find(v => v.mode === viewportMode)?.title})`} 
              onLoad={handleIframeLoad}
              style={{ width: '100%', height: '100%', border: 'none', backgroundColor: '#fff' }}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
            <div style={{ padding: '24px', textAlign: 'center' }}>
              <LayoutTemplate size={32} className="nx-text-tertiary nx-mb-2" style={{ opacity: 0.4 }} />
              <p className="nx-text-secondary" style={{ fontSize: '12px' }}>Waiting for preview server to allocate URL...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
