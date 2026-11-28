import React, { useRef, useState } from 'react';
import { PageLayout } from '../../components/layout/PageLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { SessionCard } from './components/SessionCard';
import { SearchBar } from '../../components/ui/SearchBar';
import { FilterPanel } from '../../components/ui/FilterPanel';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Plus, Activity, RefreshCw, AlertCircle } from 'lucide-react';
import type { Session } from '../../types/session';
import { getConfigurationSelectionIssue } from '../../types/session';
import {
  useSessions,
  useResumeSession,
  usePauseSession,
  useTerminateSession,
  useDeleteSession,
  useCreateSession,
  useBuilderConfigurations,
} from '../../hooks/queries/useSessions';
import toast from 'react-hot-toast';

export const Sessions: React.FC = () => {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProjectId, setNewProjectId] = useState('');
  const [selectedConfigId, setSelectedConfigId] = useState('');
  const [terminationTarget, setTerminationTarget] = useState<Session | null>(null);
  const pendingTerminations = useRef(new Set<string>());

  const { data, isLoading, error, refetch, isFetching } = useSessions({
    search: search || undefined,
    status: activeFilter || undefined,
  });

  const configurationsQuery = useBuilderConfigurations();
  const { data: configData, isLoading: configsLoading } = configurationsQuery;
  const configurations = Array.isArray(configData?.data) ? configData.data : [];
  const configurationReadIssue = configsLoading || configurationsQuery.isFetching
    ? 'Loading configuration metadata…'
    : configurationsQuery.isError || !Array.isArray(configData?.data)
      ? 'Configuration information could not be loaded. Refresh before choosing.' : null;
  const selectionIssue = configurationReadIssue || getConfigurationSelectionIssue(configurations.find(config => config.id === selectedConfigId));

  const resumeSession    = useResumeSession();
  const pauseSession     = usePauseSession();
  const terminateSession = useTerminateSession();
  const deleteSession    = useDeleteSession();
  const createSession    = useCreateSession();

  const sessions: Session[] = data?.data || [];

  const handleCreate = async () => {
    if (!newName.trim()) return;
    if (!selectedConfigId) {
      toast.error('Please select a Builder Configuration.');
      return;
    }
    if (selectionIssue) {
      toast.error(selectionIssue);
      return;
    }
    try {
      await createSession.mutateAsync({
        name: newName,
        projectId: newProjectId,
        builderConfigurationId: selectedConfigId,
      });
      toast.success('Session created');
      setShowCreate(false);
      setNewName('');
      setNewProjectId('');
      setSelectedConfigId('');
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : 'Failed to create session');
    }
  };

  const handleAction = async (action: string, id: string) => {
    if (action === 'terminate') {
      if (pendingTerminations.current.has(id)) return;
      pendingTerminations.current.add(id);
    }
    try {
      if      (action === 'resume')    await resumeSession.mutateAsync(id);
      else if (action === 'pause') {
        const result = await pauseSession.mutateAsync(id);
        if (result.status === 'failed') {
          toast.error('Stop request encountered an error. Runtime state is unverified.');
        } else {
          toast('Stop outcome is unverified. Runtime state is unverified.', { icon: '⚠️' });
        }
        return;
      }
      else if (action === 'terminate') {
        const result = await terminateSession.mutateAsync(id);
        if (result.status === 'success') {
          toast.success(result.cleanup === 'not_required'
            ? 'Session cancelled; no associated workspace required cleanup. Runtime stop is not verified.'
            : 'Session cancelled; workspace cleanup completed. Runtime stop is not verified.');
        } else {
          toast(result.status === 'partial'
            ? 'Session cancelled; workspace cleanup failed. Files may be partially or already removed. Runtime stop is not verified.'
            : 'Termination outcome is unverified. Files may be partially or already removed. Runtime stop is not verified.',
          { icon: '⚠️' });
        }
        return;
      }
      else if (action === 'delete')    await deleteSession.mutateAsync(id);
      toast.success(`Session ${action}d`);
    } catch {
      if (action === 'pause') {
        toast.error('Stop outcome is unverified because the request failed or its reply is unavailable.');
        return;
      }
      toast.error(action === 'terminate'
        ? 'Termination outcome is unverified because the request failed or its reply is unavailable. Files may be partially or already removed. Runtime stop is not verified.'
        : `Failed to ${action} session`);
    } finally {
      if (action === 'terminate') pendingTerminations.current.delete(id);
    }
  };

  if (isLoading) return (
    <PageLayout>
      <PageHeader title="Builder Sessions" />
      <LoadingSkeleton />
    </PageLayout>
  );

  if (error) return (
    <PageLayout>
      <PageHeader title="Builder Sessions" />
      <div className="nx-empty-state nx-py-12">
        <AlertCircle size={48} className="text-danger opacity-50 nx-mb-4" />
        <h3 className="nx-empty-title">Unable to Load Sessions</h3>
        <p className="nx-empty-desc">The backend may be offline. Ensure the Nexora API server is running.</p>
        <Button variant="secondary" onClick={() => refetch()} className="nx-mt-4">
          <RefreshCw size={16} /> Retry
        </Button>
      </div>
    </PageLayout>
  );

  return (
    <PageLayout>
      <div className="nx-sessions-page animate-fade-in">
        <PageHeader
          title="Builder Session Manager"
          description="Manage active AI generation sessions, collaborative environments, and preview instances."
        />

        <ConfirmDialog
          isOpen={terminationTarget !== null}
          title="Delete workspace and end session?"
          description={`For ${terminationTarget?.name ?? 'this session'}, continuing requests runtime shutdown and deletion of the workspace directory and workspace record, including unversioned files. The session record and saved versions remain, but they do not guarantee recovery. This action has no automatic restore. To stop runtimes while keeping workspace files, choose Stop Runtime.`}
          confirmLabel="Delete workspace and end session"
          isDestructive
          onCancel={() => setTerminationTarget(null)}
          onConfirm={() => {
            if (!terminationTarget) return;
            const id = terminationTarget.id;
            setTerminationTarget(null);
            void handleAction('terminate', id);
          }}
        />

        {/* Create Dialog */}
        {showCreate && (
          <div className="nx-dialog-overlay" onClick={() => setShowCreate(false)}>
            <div className="nx-dialog animate-scale-up" onClick={e => e.stopPropagation()}>
              <div className="nx-dialog-header">
                <h2 className="nx-dialog-title">Create Builder Session</h2>
              </div>
              <div className="nx-dialog-content">
                <div className="nx-form-group">
                  <label className="nx-form-label">Session Name *</label>
                  <input
                    autoFocus
                    className="nx-input"
                    placeholder="e.g. Feature/Auth-Implementation"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                  />
                </div>
                <div className="nx-form-group">
                  <label className="nx-form-label">Project / Context</label>
                  <input
                    className="nx-input"
                    placeholder="Project name or reference"
                    value={newProjectId}
                    onChange={e => setNewProjectId(e.target.value)}
                  />
                </div>
                <div className="nx-form-group">
                  <label className="nx-form-label">Builder Configuration *</label>
                  {configurationReadIssue ? (
                    <p role="status" className="nx-text-secondary" style={{ fontSize: '13px' }}>{configurationReadIssue}</p>
                  ) : configurations.length === 0 ? (
                    <p className="nx-text-danger" style={{ fontSize: '13px' }}>
                      No Builder Configurations were returned. Review configurations in Odoo before choosing.
                    </p>
                  ) : (
                    <select
                      className="nx-input"
                      value={selectedConfigId}
                      onChange={e => setSelectedConfigId(e.target.value)}
                    >
                      <option value="">— select a configuration —</option>
                      {selectedConfigId && !configurations.some(config => config.id === selectedConfigId) && (
                        <option value={selectedConfigId} disabled>Selected configuration unavailable — choose explicitly</option>
                      )}
                      {configurations.map(cfg => (
                        <option key={cfg.id} value={cfg.id} disabled={!!getConfigurationSelectionIssue(cfg)}>
                          {cfg.name} ({cfg.environment} · v{cfg.semanticVersion}){getConfigurationSelectionIssue(cfg) ? ` — ${getConfigurationSelectionIssue(cfg)}` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                  {selectedConfigId && selectionIssue && <p role="alert" className="nx-text-danger">{selectionIssue}</p>}
                  <p className="nx-text-secondary" style={{ fontSize: '13px' }}>Metadata checks only; planning and generation still check readiness.</p>
                  <Button variant="ghost" size="sm" disabled={configsLoading || configurationsQuery.isFetching} onClick={() => void configurationsQuery.refetch()}>Refresh configurations</Button>
                </div>
              </div>
              <div className="nx-dialog-footer nx-flex-between">
                <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button
                  variant="primary"
                  onClick={handleCreate}
                  disabled={!newName.trim() || !selectedConfigId || createSession.isPending || !!selectionIssue}
                >
                  {createSession.isPending ? <RefreshCw size={16} className="nx-spin nx-mr-2" /> : null}
                  Create Session
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="nx-sessions-toolbar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', maxWidth: '100%' }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Search by Project or Name..." />
            <FilterPanel
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              options={[
                { label: 'Active',     value: 'active' },
                { label: 'Idle',       value: 'idle' },
                { label: 'Terminated', value: 'terminated' },
              ]}
            />
            <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw size={16} className={isFetching ? 'nx-spin' : ''} />
            </Button>
          </div>
          <Button variant="primary" style={{ gap: '4px' }} onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Session
          </Button>
        </div>

        <div className="nx-sessions-count" style={{ marginBottom: '12px', color: 'var(--text-secondary)', fontSize: '13px' }}>
          {data?.total ?? 0} session{(data?.total ?? 0) !== 1 ? 's' : ''} total
        </div>

        {sessions.length === 0 ? (
          <div className="nx-empty-state nx-py-12">
            <div className="nx-empty-icon nx-mb-4"><Activity size={48} className="text-tertiary" /></div>
            <h3 className="nx-empty-title">No Sessions Found</h3>
            <p className="nx-empty-desc">
              {search || activeFilter
                ? 'Try adjusting your search or filter.'
                : 'Create a new builder session to start generating or editing projects.'}
            </p>
            <Button variant="primary" className="nx-mt-6" style={{ gap: '4px' }} onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Create Session
            </Button>
          </div>
        ) : (
          <div className="nx-sessions-grid">
            {sessions.map((session: Session) => (
              <SessionCard
                key={session.id}
                session={session}
                configurationWarning={session.builderConfigurationId
                  ? configurationReadIssue || getConfigurationSelectionIssue(configurations.find(config => config.id === session.builderConfigurationId)) || undefined
                  : undefined}
                onResume={() => handleAction('resume', session.id)}
                onPause={() => handleAction('pause', session.id)}
                onTerminate={() => {
                  if (!pendingTerminations.current.has(session.id)) setTerminationTarget(session);
                }}
                onDelete={() => {
                  if (confirm('Permanently delete this session?')) handleAction('delete', session.id);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
};
