import React, { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Terminal, Activity, Pause, Play, CheckCircle2, Circle, Server, Box, Coins, Settings2, BarChart2 } from 'lucide-react';
import { eventBus } from '../../events/eventBus';
import { useAIStore } from '../../stores/aiStore';
import { useOperationsStore } from '../../stores/operationsStore';
import { useLifecycleStore } from '../../stores/lifecycleStore';
import { useWebSocketStore } from '../../stores/webSocketStore';
import { useDashboardMetrics } from '../../hooks/queries/useAIOperations';
import toast from 'react-hot-toast';
import type { ProjectState } from '../../lifecycle/projectStateEngine';

export const MissionControlView = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [isPaused, setIsPaused] = useState(false);

  const { activeSessions, activeModel } = useAIStore();
  const { retryQueue } = useOperationsStore();
  const { projectStates } = useLifecycleStore();
  const { connected } = useWebSocketStore();
  const { data: dashboardMetrics, isLoading: isMetricsLoading } = useDashboardMetrics();

  const handleDownloadLogs = () => {
    if (events.length === 0) {
      toast.error('No events recorded in stream to download');
      return;
    }
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(events, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `mission-control-events-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    toast.success('Downloaded live event log');
  };

  useEffect(() => {
    const unsubscribeAll = [
      eventBus.on('ITEM_APPROVED', (p) => !isPaused && addEvent('ITEM_APPROVED', p)),
      eventBus.on('GENERATION_FAILED', (p) => !isPaused && addEvent('GENERATION_FAILED', p)),
      eventBus.on('PROJECT_STATE_CHANGED', (p) => !isPaused && addEvent('PROJECT_STATE_CHANGED', p)),
      eventBus.on('AUTOMATION_TRIGGERED', (p) => !isPaused && addEvent('AUTOMATION_TRIGGERED', p)),
      eventBus.on('ACTION_EXECUTED', (p) => !isPaused && addEvent('ACTION_EXECUTED', p))
    ];
    return () => unsubscribeAll.forEach(u => u());
  }, [isPaused]);

  const addEvent = (type: string, payload: any) => {
    setEvents(prev => [{ type, payload, time: new Date() }, ...prev].slice(0, 50));
  };

  const activeJobs = Object.values(activeSessions).filter(s => s.state !== 'Completed' && s.state !== 'Failed' && s.state !== 'Cancelled');
  
  // Aggregate lifecycle stats
  const lifecycleStats = {
    planning: 0,
    generation: 0,
    review: 0,
    deployed: 0
  };

  Array.from(projectStates.values()).forEach((state: ProjectState) => {
    if (state === 'Lead' || state === 'Discovery' || state === 'Planning') {
      lifecycleStats.planning++;
    } else if (state === 'Generation') {
      lifecycleStats.generation++;
    } else if (state === 'Review' || state === 'Revision' || state === 'Approval') {
      lifecycleStats.review++;
    } else if (state === 'Deployment' || state === 'Maintenance') {
      lifecycleStats.deployed++;
    }
  });

  const pipelineStages: any[] = [];
  return (
    <div className="nx-workspace animate-fade-in">
      <div className="nx-page-header">
        <div>
          <h1 className="nx-page-title">Mission Control</h1>
          <p className="nx-page-desc">Centralized overview of all AI operations, system health, and running pipelines.</p>
        </div>
        <div className="nx-ops-header-actions">
          <Button variant="secondary" onClick={handleDownloadLogs}>Download Logs</Button>
        </div>
      </div>

      <div className="nx-ops-kpis">
        <Card className="nx-ops-kpi">
          <div className="nx-ops-kpi-icon bg-purple-light text-purple"><Server size={20} /></div>
          <div className="nx-ops-kpi-content">
            <span className="nx-ops-kpi-label">Active Agents</span>
            <span className="nx-ops-kpi-value">{activeJobs.length}</span>
          </div>
        </Card>
        <Card className="nx-ops-kpi">
          <div className="nx-ops-kpi-icon bg-blue-light text-blue"><Box size={20} /></div>
          <div className="nx-ops-kpi-content">
            <span className="nx-ops-kpi-label">Running Generations</span>
            <span className="nx-ops-kpi-value">{activeJobs.length}</span>
          </div>
        </Card>
        <Card className="nx-ops-kpi">
          <div className="nx-ops-kpi-icon bg-orange-light text-orange"><Settings2 size={20} /></div>
          <div className="nx-ops-kpi-content">
            <span className="nx-ops-kpi-label">Automation Queue</span>
            <span className="nx-ops-kpi-value">{retryQueue.length}</span>
          </div>
        </Card>
        <Card className="nx-ops-kpi">
          <div className="nx-ops-kpi-icon bg-green-light text-success"><Coins size={20} /></div>
          <div className="nx-ops-kpi-content">
            <span className="nx-ops-kpi-label">Total AI Tokens</span>
            <span className="nx-ops-kpi-value">
              {isMetricsLoading
                ? '...'
                : dashboardMetrics?.overview?.total_tokens !== null && dashboardMetrics?.overview?.total_tokens !== undefined
                ? Number(dashboardMetrics.overview.total_tokens).toLocaleString()
                : 'Unavailable'}
            </span>
          </div>
        </Card>
      </div>

      <Card className="nx-ops-pipeline-card">
        <h3 className="nx-ops-panel-title">Generation Pipeline Status</h3>
        <div className="nx-ops-pipeline">
          {pipelineStages.length === 0 ? (
            <div className="nx-empty-state" style={{ padding: '24px 0', width: '100%' }}>
              <span className="text-secondary opacity-70">No active pipeline.</span>
            </div>
          ) : (
            pipelineStages.map((stage, idx) => (
              <React.Fragment key={stage.id}>
                <div className={`nx-ops-stage nx-ops-stage--${stage.status}`}>
                  <div className="nx-ops-stage-icon">
                    {stage.status === 'completed' ? <CheckCircle2 size={16} /> : stage.status === 'active' ? <div className="nx-spinner"></div> : <Circle size={16} />}
                  </div>
                  <span className="nx-ops-stage-label">{stage.label}</span>
                </div>
                {idx < pipelineStages.length - 1 && (
                  <div className={`nx-ops-connector nx-ops-connector--${stage.status === 'completed' ? 'active' : 'inactive'}`} />
                )}
              </React.Fragment>
            ))
          )}
        </div>
      </Card>

      <div className="nx-ops-grid">
        <div className="nx-ops-main">
          <Card className="nx-terminal-card">
            <div className="nx-terminal-header">
              <h3 className="nx-terminal-title">
                <Terminal size={18} className="nx-text-success" />
                Live Event Stream
              </h3>
              <div className="nx-terminal-actions">
                <Button variant="secondary" size="sm" onClick={() => setIsPaused(!isPaused)}>
                  {isPaused ? <Play size={14} /> : <Pause size={14} />}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setEvents([])}>Clear</Button>
              </div>
            </div>
            <div className="nx-terminal-body">
              {!connected ? (
                <div className="nx-terminal-empty" style={{ color: 'var(--danger)' }}>Event stream disconnected</div>
              ) : events.length === 0 ? (
                <div className="nx-terminal-empty">Listening for core system events...</div>
              ) : (
                events.map((e, idx) => (
                  <div key={idx} className="nx-terminal-row">
                    <span className="nx-terminal-time">{e.time.toLocaleTimeString()}</span>
                    <span className="nx-terminal-type">[{e.type}]</span>
                    <span className="nx-terminal-payload">{JSON.stringify(e.payload)}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="nx-ops-side">
          <Card className="nx-ops-panel">
            <h3 className="nx-ops-panel-title">
              <Activity size={16} className="nx-text-purple" />
              Current AI Tasks
            </h3>
            <div className="nx-ops-list">
              {activeJobs.length === 0 ? (
                <div className="nx-empty-state nx-py-4">
                  <span className="text-secondary opacity-70 text-sm">No active AI tasks running.</span>
                </div>
              ) : (
                activeJobs.slice(0, 3).map((job) => (
                  <div key={job.request.taskId} className="nx-ops-list-item">
                    <div className="nx-ops-item-header">
                      <span className="nx-ops-item-name">{(job.request.systemPrompt || job.request.prompt || 'AI Task').substring(0, 30)}...</span>
                      <Badge variant="outline" className="text-xs">{activeModel}</Badge>
                    </div>
                    <div className="nx-ops-item-progress" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                      <Badge variant={job.state === 'Executing' ? 'default' : 'outline'} className="text-xs">
                        {job.state || 'Queued'}
                      </Badge>
                      <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>In Pipeline</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="nx-ops-panel">
            <h3 className="nx-ops-panel-title">
              <BarChart2 size={16} className="nx-text-success" />
              Lifecycle Overview
            </h3>
            <div className="nx-ops-stats-list">
              {lifecycleStats.planning === 0 && lifecycleStats.generation === 0 && lifecycleStats.review === 0 && lifecycleStats.deployed === 0 ? (
                <div className="nx-empty-state nx-py-4">
                  <span className="text-secondary opacity-70 text-sm">Lifecycle data unavailable.</span>
                </div>
              ) : (
                <>
                  <div className="nx-ops-stat-row">
                    <span className="nx-ops-stat-label">In Planning</span>
                    <span className="nx-ops-stat-value">{lifecycleStats.planning}</span>
                  </div>
                  <div className="nx-ops-stat-row">
                    <span className="nx-ops-stat-label">In Generation</span>
                    <span className="nx-ops-stat-value">{lifecycleStats.generation}</span>
                  </div>
                  <div className="nx-ops-stat-row">
                    <span className="nx-ops-stat-label">Pending Review</span>
                    <span className="nx-ops-stat-value">{lifecycleStats.review}</span>
                  </div>
                  <div className="nx-ops-stat-row">
                    <span className="nx-ops-stat-label">Deployed</span>
                    <span className="nx-ops-stat-value">{lifecycleStats.deployed}</span>
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
