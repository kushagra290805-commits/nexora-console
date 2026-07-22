import React, { useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { useBuilderConfigurations, useCreateSession } from '../../../hooks/queries/useSessions';
import { useNavigate } from 'react-router-dom';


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
  const { data: configsData, isLoading } = useBuilderConfigurations();
  const createSessionMutation = useCreateSession();
  
  const [sessionName, setSessionName] = useState(`Session for ${projectName}`);
  const [selectedConfigId, setSelectedConfigId] = useState('');

  const handleCreate = async () => {
    if (!selectedConfigId) return;
    
    try {
      const session = await createSessionMutation.mutateAsync({
        name: sessionName,
        projectId,
        builderConfigurationId: selectedConfigId,
      });
      
      onClose();
      // Redirect to workspace
      navigate(`/workspace/${session.id}`);
    } catch (error) {
      console.error('Failed to create session', error);
    }
  };

  const configs = configsData?.data || [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Builder Session">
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
          {isLoading ? (
            <p>Loading configurations...</p>
          ) : (
            <select 
              value={selectedConfigId}
              onChange={(e) => setSelectedConfigId(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
            >
              <option value="" disabled>Select a configuration</option>
              {configs.map(config => (
                <option key={config.id} value={config.id}>
                  {config.name} (v{config.semanticVersion}) - {config.environment}
                </option>
              ))}
            </select>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button 
            variant="primary" 
            onClick={handleCreate} 
            disabled={!selectedConfigId || !sessionName || createSessionMutation.isPending}
          >
            {createSessionMutation.isPending ? 'Creating...' : 'Create Session'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
