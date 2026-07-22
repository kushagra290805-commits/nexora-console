import { useState } from 'react';
import { PageLayout } from '../components/layout/PageLayout';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  Play, RotateCcw, AlertTriangle, Server, Cpu, Activity,
  DollarSign, Clock, Settings, RefreshCw, CheckCircle,
  BarChart2, Loader,
} from 'lucide-react';
import { ProviderConfigDialog } from '../components/ui/ProviderConfigDialog';
import {
  useRunningJobs, useFailedJobs, useJobQueue,
  useTokenUsage, useProviders, useRetryJob, useStartJob, useModelStats,
} from '../hooks/queries/useAIOperations';

export default function AIOperations() {
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const { data: runningData, isLoading: runningLoading, refetch: refetchRunning } = useRunningJobs();
  const { data: failedData, isLoading: failedLoading, refetch: refetchFailed } = useFailedJobs(20);
  const { data: queueData, isLoading: queueLoading } = useJobQueue();
  const { data: tokenData, isLoading: tokenLoading } = useTokenUsage(24);
  const { data: providersData, isLoading: providersLoading } = useProviders();
  const { data: modelStatsData, isLoading: modelStatsLoading } = useModelStats();
  const retryJob = useRetryJob();
  const startJob = useStartJob();

  const runningJobs = runningData?.data || [];
  const failedJobs = failedData?.data || [];
  const queue = queueData?.data || [];
  const tokenUsage = tokenData; // May be null if not tracked
  const providers = Array.isArray(providersData) ? providersData : [];
  const modelStats = modelStatsData?.data; // May be null

  const successRate = failedJobs.length > 0
    ? Math.max(0, 100 - (failedJobs.length / Math.max(failedJobs.length + runningJobs.length, 1)) * 100).toFixed(1)
    : '100.0';

  return (
    <PageLayout>
      <div className="nx-ai-ops-page animate-fade-in">
        <PageHeader
          title="AI Operations"
          description="Monitor and manage AI generation workloads, model routing, and token economics across providers."
        />

        {/* Metric Strip */}
        <div className="nx-ai-ops-metrics">
          <Card className="nx-ai-ops-metric">
            <div className="nx-ai-ops-metric-icon bg-purple-light text-purple">
              {tokenLoading ? <Loader size={20} className="nx-spin" /> : <Cpu size={20} />}
            </div>
            <div className="nx-ai-ops-metric-content">
              <span className="nx-ai-ops-metric-label">Token Usage (24h)</span>
              <span className="nx-ai-ops-metric-value">
                {!tokenUsage ? 'Not Tracked' : tokenUsage.totalTokens > 1000000
                  ? `${(tokenUsage.totalTokens / 1000000).toFixed(1)}M`
                  : tokenUsage.totalTokens > 1000
                    ? `${(tokenUsage.totalTokens / 1000).toFixed(1)}K`
                    : tokenUsage.totalTokens || '0'}
              </span>
            </div>
          </Card>

          <Card className="nx-ai-ops-metric">
            <div className="nx-ai-ops-metric-icon bg-green-light text-success">
              <DollarSign size={20} />
            </div>
            <div className="nx-ai-ops-metric-content">
              <span className="nx-ai-ops-metric-label">Estimated Cost (24h)</span>
              <span className="nx-ai-ops-metric-value">
                {!tokenUsage ? 'Not Tracked' : `$${(tokenUsage.estimatedCostUsd || 0).toFixed(4)}`}
              </span>
            </div>
          </Card>

          <Card className="nx-ai-ops-metric">
            <div className="nx-ai-ops-metric-icon bg-blue-light text-blue">
              <Activity size={20} />
            </div>
            <div className="nx-ai-ops-metric-content">
              <span className="nx-ai-ops-metric-label">Success Rate</span>
              <span className="nx-ai-ops-metric-value">{successRate}%</span>
            </div>
          </Card>

          <Card className="nx-ai-ops-metric">
            <div className="nx-ai-ops-metric-icon bg-orange-light text-orange">
              <Server size={20} />
            </div>
            <div className="nx-ai-ops-metric-content">
              <span className="nx-ai-ops-metric-label">Active Providers</span>
              <span className="nx-ai-ops-metric-value">
                {providers.filter((p: any) => p.is_configured).length}/{providers.length}
              </span>
            </div>
          </Card>
        </div>

        <div className="nx-ai-ops-grid">
          <div className="nx-ai-ops-main">
            {/* Running Jobs */}
            <Card className="nx-ai-ops-panel">
              <div className="nx-ai-ops-panel-header">
                <h3 className="nx-ai-ops-panel-title">
                  Running Jobs ({runningJobs.length})
                  {runningLoading && <Loader size={14} className="nx-spin" style={{ marginLeft: '8px' }} />}
                </h3>
                <Button variant="ghost" size="sm" onClick={() => refetchRunning()}>
                  <RefreshCw size={14} />
                </Button>
              </div>
              <div className="nx-ai-ops-table">
                {runningJobs.length === 0 ? (
                  <div className="nx-empty-state nx-py-8">
                    <Activity size={32} className="text-secondary nx-mb-4 opacity-50" />
                    <h3 className="nx-empty-title">No Active Generations</h3>
                    <p className="nx-empty-desc">Your AI orchestration pipeline is currently idle.</p>
                  </div>
                ) : (
                  <>
                    <div className="nx-ai-ops-table-header">
                      <span>Job</span>
                      <span>Provider / Model</span>
                      <span>State</span>
                      <span>Actions</span>
                    </div>
                    {runningJobs.map((job: any) => (
                      <div key={job.id} className="nx-ai-ops-table-row">
                        <div className="nx-flex-col">
                          <span className="font-medium text-primary">{job.name}</span>
                          <span className="text-xs text-tertiary">#{job.id}</span>
                        </div>
                        <div className="nx-flex-col">
                          <span className="text-sm">{job.provider}</span>
                          <Badge variant="outline" className="text-xs">{job.model}</Badge>
                        </div>
                        <div className="nx-flex-center nx-gap-1 text-success">
                          <Clock size={14} /> {job.state}
                        </div>
                        <div>
                          <Button variant="secondary" size="sm" className="text-danger" disabled>Stop</Button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </Card>

            {/* Queue */}
            <Card className="nx-ai-ops-panel">
              <div className="nx-ai-ops-panel-header">
                <h3 className="nx-ai-ops-panel-title">
                  Queue ({queue.length})
                  {queueLoading && <Loader size={14} className="nx-spin" style={{ marginLeft: '8px' }} />}
                </h3>
              </div>
              <div className="nx-ai-ops-table">
                {queue.length === 0 ? (
                  <div className="nx-empty-state nx-py-8">
                    <CheckCircle size={32} className="text-success nx-mb-4 opacity-50" />
                    <h3 className="nx-empty-title">Queue is Empty</h3>
                    <p className="nx-empty-desc">All orchestration tasks have been processed.</p>
                  </div>
                ) : (
                  <>
                    <div className="nx-ai-ops-table-header">
                      <span>Job</span>
                      <span>Provider</span>
                      <span>Status</span>
                      <span>Actions</span>
                    </div>
                    {queue.map((job: any) => (
                      <div key={job.id} className="nx-ai-ops-table-row">
                        <div className="nx-flex-col">
                          <span className="font-medium text-primary">{job.name}</span>
                          <span className="text-xs text-tertiary">#{job.id}</span>
                        </div>
                        <div className="nx-flex-col">
                          <span className="text-sm">{job.provider}</span>
                          <Badge variant="outline" className="text-xs">{job.model}</Badge>
                        </div>
                        <div>
                          <Badge variant="default">Queued</Badge>
                        </div>
                        <div>
                          <Button 
                            variant="secondary" 
                            size="sm" 
                            title="Force Start"
                            onClick={() => startJob.mutate(job.id)}
                            disabled={startJob.isPending}
                          >
                            {startJob.isPending && startJob.variables === job.id ? (
                              <Loader size={14} className="nx-spin" />
                            ) : (
                              <Play size={14} />
                            )}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </Card>

            {/* Model Statistics */}
            {modelStats ? (
              <Card className="nx-ai-ops-panel">
                <div className="nx-ai-ops-panel-header">
                  <h3 className="nx-ai-ops-panel-title">
                    Model Statistics (7d)
                    {modelStatsLoading && <Loader size={14} className="nx-spin" style={{ marginLeft: '8px' }} />}
                  </h3>
                  <BarChart2 size={16} style={{ color: 'var(--text-tertiary)' }} />
                </div>
                <div className="nx-ai-ops-table">
                  <div className="nx-ai-ops-table-header">
                    <span>Model</span>
                    <span>Jobs</span>
                    <span>Success Rate</span>
                    <span>Tokens</span>
                    <span>Cost</span>
                  </div>
                  {modelStats.length === 0 ? (
                    <div className="nx-empty-state nx-py-4">
                      <span className="text-secondary opacity-70">No model usage data available.</span>
                    </div>
                  ) : (
                    modelStats.map((stat: any) => (
                      <div key={stat.model} className="nx-ai-ops-table-row">
                        <span className="font-medium text-primary" style={{ fontSize: '13px' }}>{stat.model}</span>
                        <span className="text-sm">{stat.total}</span>
                        <span className="text-sm" style={{ color: stat.successRate >= 95 ? 'var(--success)' : 'var(--warning)' }}>
                          {stat.successRate}%
                        </span>
                        <span className="text-sm">{stat.tokens > 1000 ? `${(stat.tokens / 1000).toFixed(1)}K` : stat.tokens}</span>
                        <span className="text-sm">${stat.cost.toFixed(4)}</span>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            ) : null}
          </div>

          <div className="nx-ai-ops-side">
            {/* Failures */}
            <Card className="nx-ai-ops-panel">
              <div className="nx-ai-ops-panel-header">
                <h3 className="nx-ai-ops-panel-title text-danger">
                  Failures & Retries ({failedJobs.length})
                  {failedLoading && <Loader size={14} className="nx-spin" style={{ marginLeft: '8px' }} />}
                </h3>
                <Button variant="ghost" size="sm" onClick={() => refetchFailed()}>
                  <RefreshCw size={14} />
                </Button>
              </div>
              <div className="nx-ai-ops-failures">
                {failedJobs.length === 0 ? (
                  <div className="nx-empty-state nx-py-6">
                    <CheckCircle size={24} className="text-success nx-mb-2 opacity-50" />
                    <p className="nx-empty-desc">No recent failures.</p>
                  </div>
                ) : (
                  failedJobs.map((job: any) => (
                    <div key={job.id} className="nx-ai-ops-failure-card">
                      <div className="nx-ai-ops-failure-header">
                        <span className="font-medium">{job.name}</span>
                        <Badge variant="outline" className="text-xs">Retry #{job.retryCount}</Badge>
                      </div>
                      {job.errorMessage && (
                        <div className="nx-ai-ops-failure-error">
                          <AlertTriangle size={14} />
                          <span style={{ fontSize: '12px' }}>{job.errorMessage.substring(0, 80)}</span>
                        </div>
                      )}
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '6px' }}>
                        {job.provider} • {job.model}
                      </div>
                      <div className="nx-ai-ops-failure-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full"
                          onClick={() => retryJob.mutate(Number(job.id))}
                          disabled={retryJob.isPending}
                        >
                          <RotateCcw size={14} className="nx-mr-1" />
                          {retryJob.isPending ? 'Retrying...' : 'Retry'}
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Provider Health */}
            <Card className="nx-ai-ops-panel">
              <div className="nx-ai-ops-panel-header">
                <h3 className="nx-ai-ops-panel-title">Provider Health</h3>
                {providersLoading && <Loader size={14} className="nx-spin" />}
              </div>
              <div className="nx-ai-ops-providers">
                {providers.length === 0 ? (
                  <p className="nx-empty-desc" style={{ padding: '12px 0' }}>No providers configured.</p>
                ) : (
                  providers.map((provider: any) => (
                    <div key={provider.provider_id} className="nx-ai-ops-provider">
                      <div className="nx-flex-between">
                        <span className="font-medium">{provider.provider_id?.charAt(0).toUpperCase()}{provider.provider_id?.slice(1)}</span>
                        {provider.is_configured ? (
                          <span className="nx-pulse-dot bg-success" />
                        ) : (
                          <Badge variant="outline" className="text-xs">Unconfigured</Badge>
                        )}
                      </div>
                      <div className="nx-flex-between text-xs text-secondary" style={{ marginTop: '4px' }}>
                        {provider.is_configured ? (
                          <>
                            <span>{provider.default_model || 'No model set'}</span>
                            <Button variant="ghost" size="sm" onClick={() => setSelectedProvider(provider.provider_id)} className="nx-p-0 nx-h-auto">
                              <Settings size={12} />
                            </Button>
                          </>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={() => setSelectedProvider(provider.provider_id)} className="w-full" style={{ marginTop: '6px' }}>
                            Configure Provider
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>

        <ProviderConfigDialog
          providerId={selectedProvider}
          isOpen={!!selectedProvider}
          onClose={() => setSelectedProvider(null)}
        />
      </div>
    </PageLayout>
  );
}
