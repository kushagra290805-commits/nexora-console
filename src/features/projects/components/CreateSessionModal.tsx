import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { useBuilderConfigurations, useCreateSession } from '../../../hooks/queries/useSessions';
import { useNavigate } from 'react-router-dom';
import { getConfigurationSelectionIssue } from '../../../types/session';


interface CreateSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
}

export const CreateSessionModal: React.FC<CreateSessionModalProps> = ({
  isOpen,
  onClose,
  projectId,
  projectName,
}) => {
  const navigate = useNavigate();
  const configurationsQuery = useBuilderConfigurations();
  const { data: configsData, isLoading } = configurationsQuery;
  const createSessionMutation = useCreateSession();
  
  const [sessionName, setSessionName] = useState(`Session for ${projectName}`);
  const [selectedConfigId, setSelectedConfigId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const isPending = createSessionMutation.isPending;
  const configs = Array.isArray(configsData?.data) ? configsData.data : [];
  const configurationReadIssue = isLoading || configurationsQuery.isFetching
    ? 'Loading configuration metadata…'
    : configurationsQuery.isError || !Array.isArray(configsData?.data)
      ? 'Configuration information could not be loaded. Refresh before choosing.' : null;
  const selectionIssue = configurationReadIssue || getConfigurationSelectionIssue(configs.find(config => config.id === selectedConfigId));

  // Reset form state on each open so a stale name/error never carries over.
  useEffect(() => {
    if (isOpen) {
      setSessionName(`Session for ${projectName}`);
      setSelectedConfigId('');
      setError(null);
    }
  }, [isOpen, projectName, projectId]);

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  const handleCreate = async () => {
    if (!selectedConfigId || !sessionName.trim() || !projectId) return;
    if (selectionIssue) {
      setError(selectionIssue);
      return;
    }
    // Synchronous guard: isPending only updates after a render, so double-clicks could slip through.
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError(null);
    
    try {
      const session = await createSessionMutation.mutateAsync({
        name: sessionName.trim(),
        projectId,
        builderConfigurationId: selectedConfigId,
      });
      
      onClose();
      // Redirect to workspace
      navigate(`/workspace/${session.id}`);
    } catch (err: any) {
      // Stay on the project page; surface a safe, short message.
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;
      if (typeof detail === 'string' && status && status < 500 && detail.length <= 300) {
        setError(detail);
      } else {
        setError('Failed to create session. Please try again.');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create Builder Session">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500 }}>Session Name</label>
          <input 
            type="text" 
            value={sessionName} 
            onChange={(e) => setSessionName(e.target.value)}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500 }}>Builder Configuration</label>
          {configurationReadIssue ? (
            <p role="status">{configurationReadIssue}</p>
          ) : configs.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>No builder configurations were returned. Review configurations in Odoo before choosing.</p>
          ) : (
            <select 
              value={selectedConfigId}
              onChange={(e) => setSelectedConfigId(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
            >
              <option value="" disabled>Select a configuration</option>
              {selectedConfigId && !configs.some(config => config.id === selectedConfigId) && (
                <option value={selectedConfigId} disabled>Selected configuration unavailable — choose explicitly</option>
              )}
              {configs.map(config => (
                <option key={config.id} value={config.id} disabled={!!getConfigurationSelectionIssue(config)}>
                  {config.name} (v{config.semanticVersion}) - {config.environment}{getConfigurationSelectionIssue(config) ? ` — ${getConfigurationSelectionIssue(config)}` : ''}
                </option>
              ))}
            </select>
          )}
          {selectedConfigId && selectionIssue && <p role="alert">{selectionIssue}</p>}
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Metadata checks only; planning and generation still check readiness.</p>
          <Button variant="ghost" size="sm" disabled={isLoading || configurationsQuery.isFetching} onClick={() => void configurationsQuery.refetch()}>Refresh configurations</Button>
        </div>

        {error && (
          <div role="alert" style={{ fontSize: '13px', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--danger, #ef4444)', color: 'var(--danger, #ef4444)', background: 'var(--bg-secondary)' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
          <Button variant="secondary" onClick={handleClose} disabled={isPending}>Cancel</Button>
          <Button 
            variant="primary" 
            onClick={handleCreate} 
            disabled={!selectedConfigId || !sessionName.trim() || isPending || !!selectionIssue}
          >
            {isPending ? 'Creating...' : 'Create Session'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
