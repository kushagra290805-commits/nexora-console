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
import { AICreditsAccountPanel } from '../components/ui/AICreditsAccountPanel';
import { useAuthStore } from '../stores/authStore';
import { ProviderConfigDialog } from '../components/ui/ProviderConfigDialog';
import {
  useRunningJobs, useFailedJobs, useJobQueue,
  useProviders, useRetryJob, useStartJob, useDashboardMetrics,
} from '../hooks/queries/useAIOperations';

export default function AIOperations() {
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const { data: runningData, isLoading: runningLoading, refetch: refetchRunning } = useRunningJobs();
  const { data: failedData, isLoading: failedLoading, refetch: refetchFailed } = useFailedJobs(20);
  const { data: queueData, isLoading: queueLoading } = useJobQueue();
  const { data: dashboardData, isLoading: dashboardLoading } = useDashboardMetrics(7);
  const { data: providersData, isLoading: providersLoading, isError: providersError } = useProviders();
  const retryJob = useRetryJob();
  const startJob = useStartJob();
  const admin = useAuthStore(s => ['admin', 'super_admin'].includes(s.user?.role || ''));

  const runningJobs = runningData?.data || [];
  const failedJobs = failedData?.data || [];
  const queue = queueData?.data || [];
  const dashboard = dashboardData?.data || null;
  const providers = Array.isArray(providersData) ? providersData : [];

  const overview = dashboard?.overview;
  const jobSuccessRateText = (() => {
    if (!overview) return '--';
    if (overview.job_total_count && overview.job_total_count > 0 && overview.job_success_rate !== null) {
      return `${overview.job_success_rate}%`;
    }
    return overview.job_total_count === 0 ? 'No Jobs (7d)' : '--';
  })();

  const successRateSubtext = (() => {
    if (!overview) return null;
    const parts: string[] = [];
    if (overview.job_total_count && overview.job_total_count > 0) {
      parts.push(`${overview.job_success_count}/${overview.job_total_count} pipeline jobs`);
    } else {
      parts.push('0 pipeline jobs in 7d');
    }
    if (overview.total_requests !== null && overview.total_requests !== undefined && overview.total_requests > 0) {
      const apiRate = overview.production_requests > 0 && overview.production_success_rate !== null
        ? overview.production_success_rate
        : overview.overall_success_rate;
      parts.push(`LLM API: ${apiRate}% (${overview.success_count}/${overview.total_requests} calls)`);
    } else {
      parts.push('LLM API: 0 calls');
    }
    return parts.join(' • ');
  })();

  const recentFailedCount = failedJobs.filter((j: any) => j.isWithin7d).length;
  const olderFailedCount = Math.max(0, (overview?.job_all_time_failed ?? failedJobs.length) - (overview?.job_failure_count ?? recentFailedCount));

  const formatFailureMessage = (raw: string) => {
    if (!raw) return '';
    const cleaned = raw.replace(/^Engine execution failed:\s*/i, '').trim();
    const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length > 1 && lines[0].startsWith('Traceback')) {
      return lines[lines.length - 1].slice(0, 140);
    }
    return lines[0]?.slice(0, 140) || cleaned.slice(0, 140);
  };

  const formatFailureCategory = (cat: string) => {
    if (!cat) return null;
    const labels: Record<string, { label: string; variant: 'danger' | 'warning' | 'default' | 'outline' }> = {
      truncated_json: { label: 'Truncated JSON', variant: 'warning' },
      malformed_json: { label: 'Malformed JSON', variant: 'danger' },
      schema_validation_error: { label: 'Schema Validation', variant: 'warning' },
      provider_error: { label: 'Provider Error', variant: 'danger' },
      missing_prerequisite: { label: 'Missing Prerequisite', variant: 'warning' },
      execution_error: { label: 'Execution Error', variant: 'danger' },
    };
    return labels[cat] || { label: cat.replace(/_/g, ' '), variant: 'outline' };
  };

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
              {dashboardLoading ? <Loader size={20} className="nx-spin" /> : <Cpu size={20} />}
            </div>
            <div className="nx-ai-ops-metric-content">
              <span className="nx-ai-ops-metric-label">Token Usage (7d)</span>
              <span className="nx-ai-ops-metric-value">
                {dashboardLoading ? (
                  '...'
                ) : !overview || overview.total_tokens === null || overview.total_tokens === undefined || !overview.is_tracked ? (
                  'Untracked'
                ) : overview.total_tokens > 1000000 ? (
                  `${(overview.total_tokens / 1000000).toFixed(1)}M`
                ) : overview.total_tokens > 1000 ? (
                  `${(overview.total_tokens / 1000).toFixed(1)}K`
                ) : (
                  overview.total_tokens.toLocaleString()
                )}
              </span>
              {!dashboardLoading && overview && (
                <span className="nx-ai-ops-metric-subtext">
                  {overview.prompt_tokens > 0 || overview.completion_tokens > 0 ? (
                    <>
                      Prompt: {overview.prompt_tokens > 1000 ? `${(overview.prompt_tokens / 1000).toFixed(1)}K` : overview.prompt_tokens} • Completion: {overview.completion_tokens > 1000 ? `${(overview.completion_tokens / 1000).toFixed(1)}K` : overview.completion_tokens}
                      {overview.untracked_requests_count > 0 && ` (${overview.untracked_requests_count} untracked)`}
                    </>
                  ) : overview.total_requests != null && overview.total_requests > 0 ? (
                    `${overview.total_requests} calls (${overview.untracked_requests_count || 0} usage unavailable)`
                  ) : (
                    'No token usage recorded in window'
                  )}
                </span>
              )}
            </div>
          </Card>

          <Card className="nx-ai-ops-metric">
            <div className="nx-ai-ops-metric-icon bg-green-light text-success">
              <DollarSign size={20} />
            </div>
            <div className="nx-ai-ops-metric-content">
              <span className="nx-ai-ops-metric-label">Estimated Cost (7d)</span>
              <span className="nx-ai-ops-metric-value">
                {dashboardLoading ? (
                  '...'
                ) : !overview || overview.total_cost === null || overview.total_cost === undefined || overview.cost_status === 'untracked' ? (
                  'Untracked'
                ) : (
                  `$${overview.total_cost.toFixed(4)}`
                )}
              </span>
              {!dashboardLoading && overview && (
                <span className="nx-ai-ops-metric-subtext">
                  {overview.total_cost !== null && overview.total_cost !== undefined && overview.total_cost > 0
                    ? (overview.cost_status === 'actual' ? 'Actual provider-billed rates' : 'Catalog rate estimate (USD/1k)')
                    : (overview.cost_status === 'free' ? 'Free-tier catalog models' : 'Untracked / pricing unavailable')}
                </span>
              )}
            </div>
          </Card>

          <Card className="nx-ai-ops-metric">
            <div className="nx-ai-ops-metric-icon bg-blue-light text-blue">
              <Activity size={20} />
            </div>
            <div className="nx-ai-ops-metric-content">
              <span className="nx-ai-ops-metric-label">Pipeline Job Success Rate (7d)</span>
              <span className="nx-ai-ops-metric-value">
                {dashboardLoading ? '...' : jobSuccessRateText}
              </span>
              {!dashboardLoading && successRateSubtext && (
                <span className="nx-ai-ops-metric-subtext">
                  {successRateSubtext}
                </span>
              )}
            </div>
          </Card>

          <Card className="nx-ai-ops-metric">
            <div className="nx-ai-ops-metric-icon bg-orange-light text-orange">
              <Server size={20} />
            </div>
            <div className="nx-ai-ops-metric-content">
              <span className="nx-ai-ops-metric-label">Configured Providers</span>
              <span className="nx-ai-ops-metric-value">
                {providers.filter((p: any) => p.is_configured).length}/{providers.length}
              </span>
              <span className="nx-ai-ops-metric-subtext">
                Shared registry · health shown separately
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
                      <span>Provider & Model</span>
                      <span>State</span>
                      <span>Actions</span>
                    </div>
                    {runningJobs.map((job: any) => (
                      <div key={job.id} className="nx-ai-ops-table-row">
                        <div className="nx-flex-col">
                          <span className="font-medium text-primary">{job.name}</span>
                          <span className="text-xs text-tertiary">Job #{job.id}</span>
                        </div>
                        <div className="nx-ai-ops-provider-cell">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="nx-ai-ops-provider-name">{job.provider}</span>
                            {job.executionRole && (
                              <Badge variant="outline" style={{ fontSize: '9px', padding: '0 4px', textTransform: 'capitalize' }}>
                                {job.executionRole}
                              </Badge>
                            )}
                          </div>
                          <span className="nx-ai-ops-model-tag">{job.model}</span>
                          {job.fallbackOccurred && job.requestedModel && job.requestedModel !== job.model && (
                            <span style={{ fontSize: '10px', color: 'var(--warning)', marginTop: '2px' }}>
                              Fallback from {job.requestedModel}
                            </span>
                          )}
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
                      <span>Provider & Model</span>
                      <span>State</span>
                      <span>Actions</span>
                    </div>
                    {queue.map((job: any) => (
                      <div key={job.id} className="nx-ai-ops-table-row">
                        <div className="nx-flex-col">
                          <span className="font-medium text-primary">{job.name}</span>
                          <span className="text-xs text-tertiary">Job #{job.id}</span>
                        </div>
                        <div className="nx-ai-ops-provider-cell">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="nx-ai-ops-provider-name">{job.requestedProvider || job.provider}</span>
                            <Badge variant="outline" style={{ fontSize: '9px', padding: '0 4px', textTransform: 'capitalize' }}>
                              {job.executionRole || 'Executor'}
                            </Badge>
                          </div>
                          <span className="nx-ai-ops-model-tag">{job.requestedModel || job.model}</span>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                            Requested (Pending)
                          </span>
                        </div>
                        <div>
                          <Badge variant="warning">Queued</Badge>
                        </div>
                        <div>
                          <Button 
                            variant="secondary" 
                            size="sm" 
                            title="Run queued job now"
                            onClick={() => startJob.mutate(job.id)}
                            disabled={startJob.isPending}
                          >
                            {startJob.isPending && startJob.variables === job.id ? (
                              <Loader size={14} className="nx-spin" />
                            ) : (
                              <>
                                <Play size={13} /> Run
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </Card>

            {dashboard?.provider_breakdown ? (
              <Card className="nx-ai-ops-panel">
                <div className="nx-ai-ops-panel-header">
                  <h3 className="nx-ai-ops-panel-title">
                    Provider LLM Call Statistics (7d)
                    {dashboardLoading && <Loader size={14} className="nx-spin" style={{ marginLeft: '8px' }} />}
                  </h3>
                  <BarChart2 size={16} style={{ color: 'var(--text-tertiary)' }} />
                </div>
                <div className="nx-ai-ops-table">
                  <div className="nx-ai-ops-table-header">
                    <span>Provider</span>
                    <span>API Calls</span>
                    <span>HTTP Error Rate</span>
                    <span>Tokens</span>
                    <span>Cost</span>
                  </div>
                  {dashboard.provider_breakdown.length === 0 ? (
                    <div className="nx-empty-state nx-py-4">
                      <span className="text-secondary opacity-70">No provider usage data available.</span>
                    </div>
                  ) : (
                    dashboard.provider_breakdown.map((stat: any) => (
                      <div key={stat.provider} className="nx-ai-ops-table-row" style={{ gridTemplateColumns: '2fr 1fr 1.2fr 1fr 1fr' }}>
                        <span className="font-medium text-primary" style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {stat.display_name}
                          {stat.is_test && (
                            <Badge variant="outline" style={{ fontSize: '10px', padding: '0 4px', opacity: 0.7 }}>Test</Badge>
                          )}
                        </span>
                        <span className="text-sm">{stat.requests}</span>
                        <span className="text-sm" style={{ color: stat.error_rate <= 5 ? 'var(--success)' : 'var(--warning)' }}>
                          {stat.error_rate.toFixed(1)}%
                        </span>
                        <div className="text-sm">
                          {stat.prompt_tokens > 0 || stat.completion_tokens > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span className="font-medium">{stat.tokens > 1000 ? `${(stat.tokens / 1000).toFixed(1)}K` : stat.tokens}</span>
                              <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                                P: {stat.prompt_tokens > 1000 ? `${(stat.prompt_tokens / 1000).toFixed(1)}K` : stat.prompt_tokens} • C: {stat.completion_tokens > 1000 ? `${(stat.completion_tokens / 1000).toFixed(1)}K` : stat.completion_tokens}
                              </span>
                            </div>
                          ) : (
                            <span>{stat.tokens > 1000 ? `${(stat.tokens / 1000).toFixed(1)}K` : stat.tokens}</span>
                          )}
                        </div>
                        <div className="text-sm">
                          {stat.cost !== null && stat.cost !== undefined && stat.cost > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span className="font-medium">${stat.cost.toFixed(4)}</span>
                              <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                                {stat.cost_status === 'actual' ? 'Actual' : 'Estimated'}
                              </span>
                            </div>
                          ) : stat.cost_status === 'free' ? (
                            <span className="text-secondary">Free</span>
                          ) : (
                            <span className="text-secondary">Untracked</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            ) : null}

            {admin && <AICreditsAccountPanel onConfigure={() => setSelectedProvider('ai_credits')} />}
          </div>

          <div className="nx-ai-ops-side">
            {/* Failures */}
            <Card className="nx-ai-ops-panel">
              <div className="nx-ai-ops-panel-header">
                <div>
                  <h3 className="nx-ai-ops-panel-title text-danger">
                    Failed Jobs — All-Time ({overview?.job_all_time_failed ?? failedJobs.length})
                    {failedLoading && <Loader size={14} className="nx-spin" style={{ marginLeft: '8px' }} />}
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                    {overview?.job_failure_count ?? recentFailedCount} in last 7d • {olderFailedCount} older historical
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => refetchFailed()}>
                  <RefreshCw size={14} />
                </Button>
              </div>
              <div className="nx-ai-ops-failures">
                {failedJobs.length === 0 ? (
                  <div className="nx-empty-state nx-py-6">
                    <CheckCircle size={24} className="text-success nx-mb-2 opacity-50" />
                    <p className="nx-empty-desc">No failed jobs.</p>
                  </div>
                ) : (
                  failedJobs.map((job: any) => (
                    <div key={job.id} className="nx-ai-ops-failure-card">
                      <div className="nx-ai-ops-failure-header">
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <span className="font-medium" style={{ display: 'block', wordBreak: 'break-word' }}>{job.name}</span>
                          <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                            Job #{job.id} • {job.isWithin7d ? 'Last 7d' : (job.updatedAt ? job.updatedAt.slice(0, 10) : 'Historical')}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '4px', flexShrink: 0, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Badge variant="danger" className="text-xs">Failed</Badge>
                          {job.failureCategory && (() => {
                            const catMeta = formatFailureCategory(job.failureCategory);
                            return catMeta ? (
                              <Badge variant={catMeta.variant} className="text-xs">{catMeta.label}</Badge>
                            ) : null;
                          })()}
                          {job.retryCount > 0 && (
                            <Badge variant="outline" className="text-xs">Retries: {job.retryCount}</Badge>
                          )}
                        </div>
                      </div>
                      {job.errorMessage && (
                        <div className="nx-ai-ops-failure-error">
                          <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>{formatFailureMessage(job.errorMessage)}</span>
                        </div>
                      )}
                      <div className="nx-ai-ops-failure-meta">
                        {job.executionRole && (
                          <Badge variant="outline" style={{ fontSize: '9px', padding: '0 4px', textTransform: 'capitalize' }}>
                            {job.executionRole}
                          </Badge>
                        )}
                        <span>{job.provider}</span>
                        <span>•</span>
                        <span className="nx-ai-ops-model-tag">{job.model}</span>
                        {job.fallbackOccurred && job.requestedModel && job.requestedModel !== job.model && (
                          <span style={{ fontSize: '10px', color: 'var(--warning)' }}>
                            (fallback from {job.requestedModel})
                          </span>
                        )}
                      </div>
                      <div className="nx-ai-ops-failure-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full"
                          onClick={() => retryJob.mutate(Number(job.id))}
                          disabled={retryJob.isPending}
                        >
                          <RotateCcw size={13} className="nx-mr-1" />
                          {retryJob.isPending ? 'Queueing Retry...' : 'Re-queue Job'}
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
                  <p className="nx-empty-desc" style={{ padding: '12px 0' }}>{providersError ? 'Provider inventory unavailable. Check Console API and Odoo schema.' : 'No providers configured.'}</p>
                ) : (
                  providers.map((provider: any) => (
                    <div key={provider.provider_id} className="nx-ai-ops-provider">
                      <div className="nx-flex-between">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className="font-medium">{provider.name || (provider.provider_id === 'ai_credits' ? 'AIcredits' : provider.provider_id?.charAt(0).toUpperCase() + provider.provider_id?.slice(1))}</span>
                          {provider.is_active && <Badge variant="default" className="text-xs" style={{ fontSize: '9px', padding: '1px 5px' }}>Active</Badge>}
                        </div>
                        <Badge variant="outline" className="text-xs">{provider.health_state?.replaceAll('_', ' ') || 'Unknown'}</Badge>
                      </div>
                      <div className="text-xs text-secondary" style={{ marginTop: '8px' }}>
                        {provider.is_configured ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Executor:</span>
                              <span className="nx-ai-ops-model-tag" style={{ fontSize: '10px', padding: '1px 5px' }}>
                                {provider.executor_model || provider.default_model || 'Not configured'}
                              </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Supervisor:</span>
                              <span className="nx-ai-ops-model-tag" style={{ fontSize: '10px', padding: '1px 5px' }}>
                                {provider.supervisor_model || 'Not configured'}
                              </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                              <Button variant="ghost" size="sm" onClick={() => setSelectedProvider(provider.provider_id)} style={{ fontSize: '11px', padding: '2px 6px', height: 'auto' }}>
                                <Settings size={12} style={{ marginRight: '4px' }} />{admin ? 'Configure' : 'View'}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={() => setSelectedProvider(provider.provider_id)} className="w-full" style={{ marginTop: '6px' }}>
                            {admin ? 'Configure Provider' : 'View Provider'}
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
