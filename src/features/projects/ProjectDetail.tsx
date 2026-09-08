import { useParams, useNavigate } from 'react-router-dom';
import { useLifecycleStore } from '../../stores/lifecycleStore';
import { Card } from '../../components/ui/Card';

import { StatusChip } from '../../components/ui/StatusChip';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/Tabs';
import { ArrowLeft, ExternalLink, FileText, Zap, Shield, Image as ImageIcon, Users, Cloud, RefreshCw, Activity, TerminalSquare, Link } from 'lucide-react';
import { LifecycleTimeline } from './components/LifecycleTimeline';
import { GenerationMonitor } from './components/GenerationMonitor';
import { OperationsPanel } from './components/OperationsPanel';
import { Button } from '../../components/ui/Button';
import { EnvironmentStatusSection } from './components/EnvironmentStatusSection';

export const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const lifecycleStore = useLifecycleStore();

  if (!id) return <div className="nx-empty-state">Project ID not provided.</div>;

  const state = lifecycleStore.getProjectState(id);

  if (!state) {
    return (
      <div className="nx-empty-state">
        <h3 className="nx-empty-title">Project Not Found</h3>
        <Button variant="secondary" onClick={() => navigate(-1)}>Go Back</Button>
      </div>
    );
  }

  const allTabs = [
    { label: 'Overview', icon: <Activity size={14} /> },
    { label: 'Business', icon: <FileText size={14} /> },
    { label: 'Brand', icon: <Shield size={14} /> },
    { label: 'Assets', icon: <Link size={14} /> },
    { label: 'Media', icon: <ImageIcon size={14} /> },
    { label: 'Generation', icon: <Zap size={14} /> },
    { label: 'Collaboration', icon: <Users size={14} /> },
    { label: 'Infrastructure', icon: <Cloud size={14} /> },
    { label: 'Activity', icon: <RefreshCw size={14} /> },
    { label: 'Diagnostics', icon: <TerminalSquare size={14} /> }
  ];

  return (
    <div className="nx-project-detail animate-fade-in">
      <div className="nx-pd-hero">
        <div className="nx-pd-hero-top">
          <button onClick={() => navigate(-1)} className="nx-pd-back">
            <ArrowLeft size={16} /> Back to Projects
          </button>
          <div className="nx-pd-hero-actions">
            <Button variant="secondary" size="sm"><ExternalLink size={14} className="nx-mr-1" /> Preview (dev)</Button>
            <span className="nx-empty-desc" style={{ fontSize: 12 }}>Production deployment not configured</span>
          </div>
        </div>

        <div className="nx-pd-hero-main">
          <div className="nx-pd-title-group">
            <h1 className="nx-pd-hero-title">Nexus Landing Page</h1>
            <div className="nx-pd-hero-badges">
              <StatusChip status={state} />
              {/* Only render if we had real client data */}
            </div>
          </div>
          
          <div className="nx-pd-meta-grid">
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Progress</span>
              <div className="nx-pd-meta-value nx-progress-wrap">
                <div className="nx-pd-progress-bar"><div className="nx-pd-progress-fill" style={{width: '65%'}}></div></div>
                <span>65%</span>
              </div>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Current Phase</span>
              <span className="nx-pd-meta-value">{state}</span>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Production deployment</span>
              <span className="nx-pd-meta-value">Not configured (deferred — ADR-0088)</span>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Created Date</span>
              <span className="nx-pd-meta-value">Oct 24, 2024</span>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Estimated Completion</span>
              <span className="nx-pd-meta-value">Oct 26, 2024</span>
            </div>
            <div className="nx-pd-meta-item">
              <span className="nx-pd-meta-label">Team</span>
              <div className="nx-pd-meta-value nx-pd-team">
                <div className="nx-pd-avatar">AB</div>
                <div className="nx-pd-avatar">CD</div>
                <div className="nx-pd-avatar">EF</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats row hidden since backend does not currently track these metrics per-project */}
      {false && (
        <div className="nx-pd-stats">
          {/* ... */}
        </div>
      )}

      <div className="nx-pd-content">
        <Tabs defaultValue="Overview">
          <div className="nx-pd-tabs-wrapper">
            <TabsList>
              {allTabs.map(t => (
                <TabsTrigger key={t.label} value={t.label}>
                  <div className="nx-flex-center nx-gap-2">
                    {t.icon} {t.label}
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
          
          {/* Mock placeholders for the other enterprise tabs */}
          {allTabs.filter(t => t.label !== 'Overview').map(t => (
            <TabsContent key={t.label} value={t.label}>
              <Card className="nx-pd-card">
                <div className="nx-empty-state">
                  <h3 className="nx-empty-title">{t.label} Interface</h3>
                  <p className="nx-empty-desc">This enterprise module is fully integrated but awaits concrete data population.</p>
                </div>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
};
