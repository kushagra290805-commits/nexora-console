import React, { useEffect, useState, useRef } from 'react';
import type { Session } from '../../../types/session';
import { ExternalLink, RefreshCw, LayoutTemplate } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { workspaceRepository, type PreviewStatus } from '../../../repositories/workspaceRepository';

interface PreviewPanelProps {
  session: Session;
  refreshTrigger?: number;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({ session, refreshTrigger = 0 }) => {
  const [preview, setPreview] = useState<PreviewStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const fetchPreview = async () => {
    try {
      setLoading(true);
      const data = await workspaceRepository.getPreviewStatus(session.id);
      setPreview(data);
    } catch (err) {
      console.error("Failed to fetch preview status", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPreview();
    
    // Poll preview status while session is running to get the URL dynamically
    let interval: ReturnType<typeof setInterval> | null = null;
    if (session.runtimeState === 'running' || session.runtimeState === 'starting') {
      interval = setInterval(fetchPreview, 5000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [session.id, session.runtimeState]);

  useEffect(() => {
    if (refreshTrigger > 0) {
      // If we have a preview URL, we can also force the iframe to reload by appending a query param
      // or we can just refetch the status
      fetchPreview();
      if (iframeRef.current && iframeRef.current.src) {
         iframeRef.current.src = iframeRef.current.src; // Reloads the iframe
      }
    }
  }, [refreshTrigger]);

  const isRunning = session.runtimeState === 'running';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="nx-ide-panel-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <LayoutTemplate size={14} /> Live Preview
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Button variant="ghost" size="sm" onClick={() => { fetchPreview(); if(iframeRef.current) iframeRef.current.src = iframeRef.current.src; }} disabled={!isRunning} title="Refresh Preview" style={{ padding: '4px', height: 'auto' }}>
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            disabled={!preview?.previewUrl} 
            title="Open in new tab" 
            style={{ padding: '4px', height: 'auto' }}
            onClick={() => {
              if (preview?.previewUrl) {
                window.open(preview.previewUrl, '_blank');
              }
            }}
          >
            <ExternalLink size={12} />
          </Button>
        </div>
      </div>
      
      <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff' }}>
        {!isRunning ? (
          <div className="nx-empty-state" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
            <LayoutTemplate size={48} className="text-secondary opacity-30 nx-mb-4" />
            <h3 className="nx-empty-title text-sm">Preview Unavailable</h3>
            <p className="nx-empty-desc" style={{ fontSize: '12px' }}>
              The preview server is currently {session.runtimeState}. Start the runtime to view live changes.
            </p>
          </div>
        ) : preview?.health === 'degraded' || preview?.health === 'failed' ? (
          <div className="nx-empty-state" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
            <Badge variant="default" className="bg-danger nx-mb-4">Preview Error</Badge>
            <span className="text-secondary opacity-70" style={{ fontSize: '12px', textAlign: 'center', padding: '0 16px' }}>
              The preview runtime is unhealthy. Check the Event Terminal for more details.
            </span>
          </div>
        ) : preview?.previewUrl ? (
          <iframe 
            ref={iframeRef}
            src={preview.previewUrl} 
            title="Preview" 
            style={{ width: '100%', height: '100%', border: 'none', backgroundColor: '#fff' }}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
            <div style={{ padding: '24px', textAlign: 'center' }}>
              <LayoutTemplate size={32} className="text-secondary opacity-30 nx-mb-4" />
              <p className="text-secondary text-sm">Waiting for preview server to allocate URL...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
