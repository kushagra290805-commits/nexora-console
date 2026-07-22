import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { assistantRepository } from '../../../repositories/assistantRepository';
import toast from 'react-hot-toast';

interface PatchApprovalModalProps {
  sessionId: string;
  filePath: string;
  patchContent: string;
  onApprove: () => void;
  onReject: () => void;
}

export const PatchApprovalModal: React.FC<PatchApprovalModalProps> = ({
  sessionId, filePath, patchContent, onApprove, onReject
}) => {
  const [isApproving, setIsApproving] = useState(false);

  const handleApprove = async () => {
    setIsApproving(true);
    const toastId = toast.loading('Applying patch...');
    try {
      const res = await assistantRepository.approvePatch(sessionId, filePath, patchContent);
      if (res.status === 'success') {
        toast.success('Patch applied and checkpointed successfully', { id: toastId });
        onApprove();
      } else {
        toast.error('Failed to apply patch: ' + res.error, { id: toastId });
      }
    } catch (err: any) {
      toast.error('Error applying patch: ' + err.message, { id: toastId });
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'var(--bg-primary)',
        border: '1px solid var(--border-color)',
        borderRadius: '8px',
        width: '600px',
        maxWidth: '90%',
        maxHeight: '90vh',
        display: 'flex', flexDirection: 'column'
      }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Review AI Patch</h3>
          <Button variant="ghost" size="sm" onClick={onReject} disabled={isApproving}>
            <X size={16} />
          </Button>
        </div>
        
        <div style={{ padding: '16px', flex: 1, overflowY: 'auto' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '12px', fontSize: '13px' }}>
            Target file: <strong>{filePath}</strong>
          </p>
          <pre style={{
            backgroundColor: 'var(--bg-secondary)',
            padding: '12px',
            borderRadius: '4px',
            fontSize: '12px',
            color: 'var(--text-primary)',
            overflowX: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all'
          }}>
            {patchContent}
          </pre>
        </div>
        
        <div style={{ padding: '16px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button variant="secondary" onClick={onReject} disabled={isApproving}>
            Reject
          </Button>
          <Button variant="primary" onClick={handleApprove} disabled={isApproving}>
            <Check size={16} className="nx-mr-2" />
            Approve & Apply
          </Button>
        </div>
      </div>
    </div>
  );
};
