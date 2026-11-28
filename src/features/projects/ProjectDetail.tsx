import { useParams, useNavigate } from 'react-router-dom';
import { useLifecycleStore } from '../../stores/lifecycleStore';
import { useProject } from '../../hooks/queries/useProjects';
import { Card } from '../../components/ui/Card';

import { StatusChip } from '../../components/ui/StatusChip';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/Tabs';
import { ArrowLeft, ExternalLink, FileText, Zap, Shield, Image as ImageIcon, Users, Cloud, RefreshCw, Activity, TerminalSquare, Link, Play } from 'lucide-react';
import { LifecycleTimeline } from './components/LifecycleTimeline';
import { GenerationMonitor } from './components/GenerationMonitor';
import { OperationsPanel } from './components/OperationsPanel';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EnvironmentStatusSection } from './components/EnvironmentStatusSection';
import { CreateSessionModal } from './components/CreateSessionModal';
import { useWebSocketStore } from '../../stores/webSocketStore';
import { useWebSocketSubscription } from '../../hooks/useWebSocketSubscription';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { sessionRepository } from '../../repositories/sessionRepository';
import { workspaceRepository } from '../../repositories/workspaceRepository';
import { ROUTES } from '../../constants/routes';

export const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const lifecycleStore = useLifecycleStore();
  const [isCreateSessionOpen, setIsCreateSessionOpen] = useState(false);
  const previewScope = useMemo(() => ({ projectId: id }), [id]);
  const currentPreviewScope = useRef<typeof previewScope | null>(null);
  const previewRequest = useRef<AbortController | null>(null);
  const [checkingPreviewScope, setCheckingPreviewScope] = useState<typeof previewScope | null>(null);

  const { data: project, isLoading, error } = useProject(id || '');
  const { connect } = useWebSocketStore();
  
  useWebSocketSubscription('SUBSCRIBE_PROJECT', id ? parseInt(id, 10) : undefined);

  useEffect(() => {
    connect();
  }, [connect]);

  useLayoutEffect(() => {
    currentPreviewScope.current = previewScope;
    return () => {
      if (currentPreviewScope.current === previewScope) {
        currentPreviewScope.current = null;
        previewRequest.current?.abort();
        previewRequest.current = null;
      }
    };
  }, [previewScope]);

  const handlePreview = async () => {
    if (currentPreviewScope.current !== previewScope) return;
    if (!id || project?.id !== id) {
      toast.error('Current project details are unavailable. Reload before choosing a preview.');
      return;
    }
    previewRequest.current?.abort();
    const controller = new AbortController();
    previewRequest.current = controller;
    setCheckingPreviewScope(previewScope);
    const isCurrent = () => currentPreviewScope.current === previewScope &&
      previewRequest.current === controller && !controller.signal.aborted;
    try {
      const list = await sessionRepository.getSessions(undefined, controller.signal);
      if (!isCurrent()) return;
      // The existing authorized list is bounded. A partial snapshot cannot
      // establish absence or an unambiguous project preview.
      if (!Array.isArray(list?.data) || !Number.isInteger(list.total) || list.total !== list.data.length ||
          list.data.some(session => !session || !('projectRecordId' in session) ||
            (session.projectRecordId !== null && typeof session.projectRecordId !== 'string'))) {
        throw new Error('Session ownership snapshot unavailable or incomplete');
      }
      const owned = list.data.filter(session => session.projectRecordId === id);
      if (owned.some(session => !/^[1-9]\d*$/.test(session.id)) || new Set(owned.map(session => session.id)).size !== owned.length) {
        throw new Error('Session identifiers unavailable');
      }
      if (!owned.length) {
        toast('No associated builder session was returned for this project.');
        return;
      }
      const previews = await Promise.all(owned.map(async session => ({
        session, preview: await workspaceRepository.getPreviewStatus(session.id, controller.signal),
      })));
      if (!isCurrent()) return;
      if (previews.some(({ preview }) => !preview || typeof preview.status !== 'string')) {
        throw new Error('Preview status unavailable');
      }
      const eligible = previews.filter(({ preview }) => preview.status === 'running' &&
        typeof preview.previewUrl === 'string' && preview.previewUrl.length > 0 &&
        preview.health !== 'failed' && preview.health !== 'degraded');
      if (eligible.length === 1) {
        // Internal workspace navigation preserves its current preview reader
        // and URL handling; never open a URL taken from project content.
        navigate(`/workspace/${eligible[0].session.id}`);
      } else if (eligible.length > 1) {
        const choices = eligible.slice(0, 6).map(({ session }) => `#${session.id}`).join(', ');
        toast(`Multiple project sessions report previews (${choices}${eligible.length > 6 ? ', …' : ''}). Choose the intended session in Builder Sessions.`);
        navigate(ROUTES.PRIVATE.SESSIONS);
      } else if (owned.length === 1) {
        toast(previews[0].preview.status === 'stopped'
          ? 'Preview is reported stopped. Opening its workspace to inspect current status.'
          : 'Preview availability is unverified. Opening its workspace to inspect current status.');
        navigate(`/workspace/${owned[0].id}`);
      } else {
        toast('No running preview was reported. Choose a project session in Builder Sessions to inspect its status.');
        navigate(ROUTES.PRIVATE.SESSIONS);
      }
    } catch {
      if (isCurrent()) toast.error('Could not load complete project preview information. Please try again.');
    } finally {
      if (isCurrent()) {
        setCheckingPreviewScope(null);
        previewRequest.current = null;
        controller.abort();
      }
    }
  };

  if (!id) return <div className="nx-empty-state">Project ID not provided.</div>;

  const state = lifecycleStore.getProjectState(id) || project?.status || 'draft';

  if (isLoading) {
    return <div className="nx-empty-state">Loading project details...</div>;
  }

  if (error || !project) {
    return (
      <div className="nx-empty-state">
        <h3 className="nx-empty-title">Project Not Found</h3>
        <p className="nx-empty-desc">This project may not exist or you do not have permission to view it.</p>
        <Button variant="secondary" onClick={() => navigate(-1)}>Go Back</Button>
      </div>
    );
  }

  const allTabs = [
    { label: 'Overview', icon: <Activity size={14} />, isSupported: true },
    { label: 'Business', icon: <FileText size={14} />, isSupported: false },
    { label: 'Brand', icon: <Shield size={14} />, isSupported: false },
    { label: 'Assets', icon: <Link size={14} />, isSupported: false },
    { label: 'Media', icon: <ImageIcon size={14} />, isSupported: false },
    { label: 'Generation', icon: <Zap size={14} />, isSupported: false },
    { label: 'Collaboration', icon: <Users size={14} />, isSupported: false },
    { label: 'Infrastructure', icon: <Cloud size={14} />, isSupported: false },
    { label: 'Activity', icon: <RefreshCw size={14} />, isSupported: false },
    { label: 'Diagnostics', icon: <TerminalSquare size={14} />, isSupported: false }
  ];

  return (
    <div className="nx-project-detail animate-fade-in">
      <div className="nx-pd-hero">
        <div className="nx-pd-hero-top">
          <button onClick={() => navigate(-1)} className="nx-pd-back">
            <ArrowLeft size={16} /> Back to Projects
          </button>
          <div className="nx-pd-hero-actions">
            <Button 
              variant="primary" 
              size="sm"
              onClick={() => setIsCreateSessionOpen(true)}
            >
              <Play size={14} className="nx-mr-1" /> New Builder Session
            </Button>
            <Button 
              variant="secondary" 
              size="sm"
              onClick={() => void handlePreview()}
              disabled={checkingPreviewScope === previewScope}
              aria-busy={checkingPreviewScope === previewScope}
            >
              <ExternalLink size={14} className="nx-mr-1" /> {checkingPreviewScope === previewScope ? 'Checking preview…' : 'Preview (dev)'}
            </Button>
            <span className="nx-empty-desc" style={{ fontSize: 12 }}>Production deployment not configured</span>
          </div>
        </div>

        <div className="nx-pd-hero-main">
          <div className="nx-pd-title-group">
            <h1 className="nx-pd-hero-title">{project.name}</h1>
            <div className="nx-pd-hero-badges">
              <StatusChip status={state} />
            </div>
          </div>
          
          <div className="nx-pd-meta-grid">
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Current Phase</span>
              <span className="nx-pd-meta-value" style={{ textTransform: 'capitalize' }}>{state}</span>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Production deployment</span>
              <span className="nx-pd-meta-value">Not configured (deferred — ADR-0088)</span>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Created Date</span>
              <span className="nx-pd-meta-value">
                {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Estimated Completion</span>
              <span className="nx-pd-meta-value" style={{ color: 'var(--text-tertiary)' }}>
                Not scheduled (Agile)
              </span>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Client / Partner</span>
              <span className="nx-pd-meta-value">
                {project.client && project.client !== 'N/A' ? project.client : 'Internal / Unassigned'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="nx-pd-content">
        <Tabs defaultValue="Overview">
          <div className="nx-pd-tabs-wrapper">
            <TabsList>
              {allTabs.map(t => (
                <TabsTrigger key={t.label} value={t.label}>
                  <div className="nx-flex-center nx-gap-2">
                    {t.icon} {t.label}
                    {!t.isSupported && (
                      <Badge variant="outline" style={{ fontSize: '9px', padding: '0 4px', opacity: 0.6 }}>
                        Planned
                      </Badge>
                    )}
                  </div>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          
          <TabsContent value="Overview">
            <div className="nx-pd-grid">
              <div className="nx-pd-main">
                <GenerationMonitor projectId={id} />
                <div style={{ marginTop: 16 }}>
                  <EnvironmentStatusSection projectId={id} />
                </div>
              </div>
              <div className="nx-pd-side">
                <Card className="nx-pd-card">
                  <h3 className="nx-pd-card-title">Lifecycle Timeline</h3>
                  <LifecycleTimeline currentState={state} />
                </Card>
                <OperationsPanel projectId={id} />
              </div>
            </div>
          </TabsContent>
          
          {allTabs.filter(t => !t.isSupported).map(t => (
            <TabsContent key={t.label} value={t.label}>
              <Card className="nx-pd-card">
                <div className="nx-empty-state">
                  <h3 className="nx-empty-title">{t.label} (Planned Module)</h3>
                  <p className="nx-empty-desc">
                    This subsystem is planned for enterprise integration. Backend Odoo models are not yet registered for this module.
                  </p>
                </div>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <CreateSessionModal 
        isOpen={isCreateSessionOpen}
        onClose={() => setIsCreateSessionOpen(false)}
        projectId={id}
        projectName={project.name}
      />
    </div>
  );
};
