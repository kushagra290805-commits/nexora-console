import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { LoadingSkeleton } from '../../../components/feedback/LoadingSkeleton';
import { useClientEnvironments, useProjectCapabilities, useProvisionEnvironment, useDeleteEnvironment } from '../../../hooks/queries/useClientEnvironment';
import { workspaceRepository } from '../../../repositories/workspaceRepository';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';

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
  const preview = useQuery({
    queryKey: ['previewStatus', sessionId],
    queryFn: () => workspaceRepository.getPreviewStatus(sessionId!),
    enabled: !!sessionId,
  });

  const isLoading = envs.isLoading || caps.isLoading;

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

      {/* Client environments */}
      <Card className="nx-pd-card">
        <h3 className="nx-pd-card-title">Client Environments</h3>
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
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={provision.isPending}
                    onClick={async () => {
                      try {
                        await provision.mutateAsync(env.id);
                        toast.success('Provision requested');
                      } catch (e: any) {
                        toast.error(e?.response?.data?.detail || 'Provision failed');
                      }
                    }}
                  >
                    Provision
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={del.isPending}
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
            {preview?.data?.previewUrl ? (
              <a href={preview.data.previewUrl} target="_blank" rel="noreferrer" className="nx-link">
                Open preview
              </a>
            ) : (
              <span className="nx-empty-desc">No preview URL (start a session runtime)</span>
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
