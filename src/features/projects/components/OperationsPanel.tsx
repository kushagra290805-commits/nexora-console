import { useOperationsStore } from '../../../stores/operationsStore';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { ShieldAlert, PlayCircle } from 'lucide-react';
import { eventBus } from '../../../events/eventBus';
import { Button } from '../../../components/ui/Button';

interface OperationsPanelProps {
  projectId: string;
}

export const OperationsPanel = ({ projectId: _projectId }: OperationsPanelProps) => {
  const operationsStore = useOperationsStore();
  const history = Array.from(operationsStore.history.values());
  const failures = Array.from(operationsStore.failures.entries()).map(([id, error]) => ({ id, error }));

  const fireMockApproval = () => {
    eventBus.emit('ITEM_APPROVED', { sessionId: 'mock', approvalId: 'test' });
  };
  const fireMockFail = () => {
    eventBus.emit('GENERATION_FAILED', { sessionId: 'mock', errors: ['API Timeout'] });
  };

  return (
    <div className="nx-ops-panel">
      <Card className="nx-pd-card nx-ops-history">
        <h3 className="nx-pd-title nx-pd-title--icon">
          <PlayCircle size={20} className="nx-text-accent" />
          Automation History
        </h3>
        {history.length === 0 ? (
          <p className="nx-empty-state">No automations executed yet.</p>
        ) : (
          <div className="nx-ops-history-list">
            {history.map(h => (
              <div key={h.id} className="nx-ops-history-item">
                <div className="nx-ops-history-header">
                  <span className="nx-ops-history-id">{h.ruleId}</span>
                  <Badge variant={h.success ? 'success' : 'danger'}>{h.success ? 'Success' : 'Failed'}</Badge>
                </div>
                <p className="nx-ops-history-time">{new Date(h.timestamp).toLocaleString()}</p>
                <div className="nx-ops-history-logs">
                  {h.logs.map((l: string, idx: number) => (
                    <div key={idx} className="nx-ops-history-log">- {l}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="nx-ops-dev-tools">
          <p className="nx-ops-dev-label">Developer Tools - Mock Inbound Events</p>
          <div className="nx-ops-dev-actions">
            <Button variant="secondary" onClick={fireMockApproval}>Mock Approval Event</Button>
            <Button onClick={fireMockFail}>Mock Failure Event</Button>
          </div>
        </div>
      </Card>
      
      <Card className="nx-pd-card nx-ops-failures">
        <h3 className="nx-pd-title nx-pd-title--icon nx-text-danger">
          <ShieldAlert size={20} />
          Retry Queue & Failures
        </h3>
        {failures.length === 0 ? (
          <p className="nx-empty-state">Queue is empty.</p>
        ) : (
          <div className="nx-ops-failure-list">
            {failures.map(f => (
              <div key={f.id} className="nx-ops-failure-item">
                <p className="nx-ops-failure-id">Action Failed</p>
                <p className="nx-ops-failure-error">{f.error}</p>
                <Button variant="secondary" className="nx-ops-failure-btn">Retry Action</Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
