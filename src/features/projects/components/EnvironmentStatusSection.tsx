import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { LoadingSkeleton } from '../../../components/feedback/LoadingSkeleton';
import { useClientEnvironments, useProjectCapabilities, useProvisionEnvironment, useDeleteEnvironment, useCreateEnvironment, useProvisionModules, useLeadEnvironmentBinding, useConfigureLeadEnvironment } from '../../../hooks/queries/useClientEnvironment';
import { workspaceRepository } from '../../../repositories/workspaceRepository';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../../stores/authStore';
import { useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import type { ClientEnvironment } from '../../../types/clientEnvironment';

function reasonLabel(reason: string): string {
  const map: Record<string, string> = {
    AVAILABLE: 'Available',
    TOKEN_INACTIVE: 'Token inactive',
    TOKEN_EXPIRED: 'Token expired',
    ENV_NOT_READY: 'Environment not ready',
    ENV_DELETED: 'Deleted',
    NOT_READY: 'Not ready',
    UNKNOWN: 'Unknown',
    NO_ENVIRONMENT: 'No environment',
    DERIVED_FROM_MODULE_PLAN: 'Derived',
    UNAVAILABLE: 'Unavailable',
  };
  return map[reason] || reason;
}

function pillVariant(status: string): 'default' | 'success' | 'warning' | 'danger' | 'outline' {
  if (['ready', 'provisioned'].includes(status)) return 'success';
  if (['provisioning', 'provisioning_modules'].includes(status)) return 'warning';
  if (['failed', 'partial'].includes(status)) return 'danger';
  if (['draft', 'none'].includes(status)) return 'outline';
  return 'default';
}

export const EnvironmentStatusSection = ({ projectId, sessionId }: { projectId: string; sessionId?: string }) => {
  const envs = useClientEnvironments(projectId);
  const caps = useProjectCapabilities(projectId);
  const provision = useProvisionEnvironment();
  const del = useDeleteEnvironment();
  const createEnv = useCreateEnvironment(projectId);
  const provisionModules = useProvisionModules();
  const isAdmin = useAuthStore((s) => ['admin', 'super_admin'].includes(s.user?.role || ''));
  const leadBinding = useLeadEnvironmentBinding(projectId, isAdmin);
  const configureLead = useConfigureLeadEnvironment(projectId);
  const [environmentName, setEnvironmentName] = useState('');
  const [pendingLeadAction, setPendingLeadAction] = useState<{ env: ClientEnvironment; action: 'provision' | 'rotate' } | null>(null);
  const preview = useQuery({
    queryKey: ['previewStatus', sessionId],
    queryFn: () => workspaceRepository.getPreviewStatus(sessionId!),
    enabled: !!sessionId,
  });

  const isLoading = envs.isLoading || caps.isLoading || (isAdmin && leadBinding.isLoading);

  if (isLoading) return <LoadingSkeleton />;

  if (envs.error) {
    return (
      <Card className="nx-pd-card">
        <p className="nx-empty-desc">Unable to load environment status.</p>
      </Card>
    );
  }

  const environments = envs.data?.data || [];
  const capData = caps.data;

  return (
    <div className="nx-stack">
      <Modal isOpen={pendingLeadAction !== null} onClose={() => { if (!provisionModules.isPending && !configureLead.rotate.isPending) setPendingLeadAction(null); }} title={pendingLeadAction?.action === 'rotate' ? 'Confirm lead credential rotation' : 'Confirm lead capability provisioning'}>
        <p>{pendingLeadAction?.action === 'rotate'
          ? 'Existing consumers will lose access immediately. Restart previews after rotation to use the new credential.'
          : 'Install the approved lead-capture capability using the existing CRM module policy in this environment only.'}</p>
        <p>Project {projectId} · {pendingLeadAction?.env.name}</p>
        <Button variant="secondary" disabled={provisionModules.isPending || configureLead.rotate.isPending} onClick={() => setPendingLeadAction(null)}>Cancel</Button>
        <Button disabled={provisionModules.isPending || configureLead.rotate.isPending} onClick={async () => {
          if (!pendingLeadAction) return;
          try {
            if (pendingLeadAction.action === 'provision') {
              await provisionModules.mutateAsync({ envId: pendingLeadAction.env.id, payload: { capabilities: [...new Set([...(pendingLeadAction.env.modulePlan?.capabilities || []), 'leads'])] } });
              await caps.refetch();
              toast.success('Lead capability provisioning completed');
            } else {
              await configureLead.rotate.mutateAsync(pendingLeadAction.env.id);
              toast.success('Lead credential rotated. Restart preview to use the new credential.');
            }
            setPendingLeadAction(null);
          } catch (e: any) { toast.error(e?.response?.data?.detail || 'Lead configuration failed'); }
        }}>Confirm {pendingLeadAction?.action === 'rotate' ? 'rotation' : 'provisioning'}</Button>
      </Modal>
      {/* Backend status */}
      <Card className="nx-pd-card">
        <h3 className="nx-pd-card-title">Backend Status</h3>
        {!capData || !capData.available ? (
          <p className="nx-empty-desc">
            {capData?.reason === 'NO_ENVIRONMENT' ? 'No client environment yet — backend status will appear after provisioning.' : 'Backend status unavailable — no authoritative module plan is available for this project.'}
          </p>
        ) : (
          <div className="nx-stack">
            <div className="nx-flex-center nx-gap-2">
              <span className="nx-label">Backend required</span>
              <Badge variant={capData.backendRequired ? 'warning' : 'outline'}>
                {capData.backendRequired ? 'Required' : 'Not required'}
              </Badge>
              <Badge variant="outline">{reasonLabel(capData.reason)}</Badge>
            </div>
            <div>
              <span className="nx-label">Capabilities</span>
              <div className="nx-flex-center nx-gap-2" style={{ flexWrap: 'wrap', marginTop: 6 }}>
                {(capData.capabilities || []).length === 0 ? (
                  <span className="nx-empty-desc">None</span>
                ) : (
                  capData.capabilities!.map((c) => (
                    <Badge key={c} variant="default">{c}</Badge>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Card>

      {isAdmin && <Card className="nx-pd-card">
        <h3 className="nx-pd-card-title">Lead capture for preview</h3>
        <p className="nx-empty-desc">Choose a ready environment owned by this project with the leads capability. The browser never receives the client API credential.</p>
        {leadBinding.isError ? <p role="alert" className="nx-text-danger">Lead configuration could not be loaded.</p> : <>
          <label className="nx-label" htmlFor="lead-environment-select">Project-owned lead environment</label>
          <select className="nx-input" id="lead-environment-select" value={leadBinding.data?.environmentId || ''} onChange={async (event) => {
            const selected = environments.find((item) => item.id === event.target.value);
            if (!selected) return;
            try { await configureLead.bind.mutateAsync(Number(selected.id)); toast.success('Lead environment selected'); }
            catch (e: any) { toast.error(e?.response?.data?.detail || 'Binding failed'); }
          }} disabled={configureLead.bind.isPending || configureLead.issue.isPending || configureLead.rotate.isPending}>
            <option value="" disabled>Select a ready leads environment</option>
            {environments.filter((item) => item.status === 'ready' && item.modulePlan?.capabilities?.includes('leads')).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <p className="nx-empty-desc" style={{ marginTop: 8 }}>
            {leadBinding.data?.hasCredential ? `Encrypted credential stored · expires ${leadBinding.data.expiresAt || 'unknown'}` : leadBinding.data?.hasActiveCredential ? 'Existing credential active; secure preview handoff unavailable. Explicit rotation is required to enable it.' : 'No lead credential issued'}
          </p>
          {leadBinding.data?.environmentId && <div className="nx-flex-center nx-gap-2">
            {!leadBinding.data?.hasActiveCredential ? <Button variant="secondary" size="sm" disabled={configureLead.issue.isPending} onClick={async () => {
              try { await configureLead.issue.mutateAsync(leadBinding.data!.environmentId!); toast.success('Lead credential issued and stored securely'); }
              catch (e: any) { toast.error(e?.response?.data?.detail || 'Credential issuance failed'); }
            }}>Issue lead credential</Button> : <Button variant="secondary" size="sm" disabled={configureLead.rotate.isPending} onClick={() => {
              const env = environments.find(item => item.id === leadBinding.data?.environmentId);
              if (env) setPendingLeadAction({ env, action: 'rotate' });
            }}>Rotate lead credential</Button>}
          </div>}
        </>}
      </Card>}

      {/* Client environments */}
      <Card className="nx-pd-card">
        <div className="nx-flex-between" style={{ marginBottom: 16 }}>
          <h3 className="nx-pd-card-title" style={{ marginBottom: 0 }}>Client Environments</h3>
          <label className="nx-label" htmlFor="new-environment-name">Environment name</label>
          <input className="nx-input" id="new-environment-name" value={environmentName} maxLength={100}
            onChange={(event) => setEnvironmentName(event.target.value)} placeholder="New environment name" />
          <Button
            variant="primary"
            size="sm"
            disabled={createEnv.isPending || !environmentName.trim()}
            onClick={async () => {
              const name = environmentName.trim();
              if (!name) return;
              try {
                await createEnv.mutateAsync({ name });
                setEnvironmentName('');
                toast.success('Environment created');
              } catch (e: any) {
                toast.error(e?.response?.data?.detail || 'Creation failed');
              }
            }}
          >
            {createEnv.isPending ? 'Creating...' : 'Create Environment'}
          </Button>
        </div>
        {environments.length === 0 ? (
          <p className="nx-empty-desc">No client environments linked to this project.</p>
        ) : (
          <div className="nx-stack">
            {environments.map((env) => (
              <div key={env.id} className="nx-env-card">
                <div className="nx-flex-between">
                  <strong>{env.name}</strong>
                  <Badge variant={pillVariant(env.status)}>{env.status}</Badge>
                </div>
                <div className="nx-env-meta">
                  <span>ID {env.id}</span>
                  {env.errorMessage ? <span className="nx-text-danger">{env.errorMessage}</span> : null}
                </div>
                <div className="nx-flex-center nx-gap-2" style={{ marginTop: 8 }}>
                  <span className="nx-label">Module provisioning</span>
                  <Badge variant={pillVariant(env.moduleProvisioningState)}>{env.moduleProvisioningState}</Badge>
                  {env.modulePlan ? (
                    <span className="nx-empty-desc">
                      plan: {(env.modulePlan.modules || []).map((m) => m.name).join(', ') || 'none'}
                      {env.modulePlan.unresolvedCapabilities && env.modulePlan.unresolvedCapabilities.length > 0 ? ` (+${env.modulePlan.unresolvedCapabilities.length} unresolved)` : ''}
                    </span>
                  ) : null}
                </div>
                {env.moduleProvisioningResult ? (
                  <div className="nx-empty-desc" style={{ marginTop: 4 }}>
                    installed: {(env.moduleProvisioningResult.installed || []).join(', ') || 'none'}
                    {env.moduleProvisioningResult.skipped?.length ? ` · skipped: ${env.moduleProvisioningResult.skipped.join(', ')}` : ''}
                  </div>
                ) : null}
                {env.moduleProvisioningError ? (
                  <div className="nx-text-danger" style={{ marginTop: 4 }}>{env.moduleProvisioningError}</div>
                ) : null}
                <div className="nx-flex-center nx-gap-2" style={{ marginTop: 8 }}>
                  <span className="nx-label">Client API</span>
                  <Badge variant={env.clientApi.available ? 'success' : 'outline'}>
                    {env.clientApi.available ? 'Available' : 'Unavailable'}
                  </Badge>
                  <Badge variant="outline">{reasonLabel(env.clientApi.reason)}</Badge>
                </div>
                <div className="nx-flex-center nx-gap-2" style={{ marginTop: 10 }}>
                  {isAdmin && env.status === 'ready' && !env.modulePlan?.capabilities?.includes('leads') && <Button
                    variant="secondary" size="sm" disabled={provisionModules.isPending}
                    onClick={() => setPendingLeadAction({ env, action: 'provision' })}>Enable lead capture</Button>}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={provision.isPending || ['provisioning', 'ready', 'deleting', 'deleted'].includes(env.status)}
                    onClick={async () => {
                      try {
                        await provision.mutateAsync(env.id);
                        toast.success('Provision requested');
                      } catch (e: any) {
                        toast.error(e?.response?.data?.detail || 'Provision failed');
                      }
                    }}
                  >
                    {provision.isPending && provision.variables === env.id ? 'Provisioning...' : 'Provision'}
                  </Button>
                  
                  {env.status === 'ready' && ['none', 'partial', 'failed'].includes(env.moduleProvisioningState) && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={provisionModules.isPending || env.moduleProvisioningState === 'provisioning'}
                      onClick={async () => {
                        try {
                          const capabilities = capData?.capabilities || [];
                          await provisionModules.mutateAsync({ envId: env.id, payload: { capabilities } });
                          toast.success('Module provision requested');
                        } catch (e: any) {
                          toast.error(e?.response?.data?.detail || 'Module provision failed');
                        }
                      }}
                    >
                      {provisionModules.isPending && provisionModules.variables?.envId === env.id ? 'Provisioning Modules...' : 'Provision Modules'}
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={del.isPending || ['provisioning', 'deleting', 'deleted'].includes(env.status)}
                    onClick={async () => {
                      if (!confirm('Delete this environment?')) return;
                      try {
                        await del.mutateAsync(env.id);
                        toast.success('Delete requested');
                      } catch (e: any) {
                        toast.error(e?.response?.data?.detail || 'Delete failed');
                      }
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Preview / runtime — reuse existing surfaces, distinguish from production */}
      <Card className="nx-pd-card">
        <h3 className="nx-pd-card-title">Preview / Runtime</h3>
        <div className="nx-stack">
          <div className="nx-flex-center nx-gap-2">
            <span className="nx-label">Preview</span>
            {!sessionId ? (
              <span className="nx-empty-desc">Use Preview (dev) to find a project session and inspect its preview.</span>
            ) : preview.isError ? (
              <span className="nx-empty-desc">Preview status could not be loaded.</span>
            ) : preview.isLoading ? (
              <span className="nx-empty-desc">Loading preview status…</span>
            ) : preview?.data?.previewUrl ? (
              <a href={preview.data.previewUrl} target="_blank" rel="noreferrer" className="nx-link">
                Open preview
              </a>
            ) : (
              <span className="nx-empty-desc">A preview URL is not currently reported for this session.</span>
            )}
            {preview?.data?.status ? <Badge variant="outline">{String(preview.data.status)}</Badge> : null}
          </div>
          <div className="nx-flex-center nx-gap-2">
            <span className="nx-label">Client API</span>
            <span className="nx-empty-desc">Server-side availability shown per environment above (no token in browser).</span>
          </div>
          <div className="nx-flex-center nx-gap-2">
            <span className="nx-label">Production deployment</span>
            <Badge variant="outline">Not configured</Badge>
            <span className="nx-empty-desc">Deferred — Vite dev proxy is development-only (ADR-0088).</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
