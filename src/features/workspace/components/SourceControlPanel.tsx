import React, { useState, useEffect } from 'react';
import { GitBranch, ChevronRight, ChevronDown, Check } from 'lucide-react';
import { gitRepository, type GitStatus, type GitCommit as GitCommitType } from '../../../repositories/gitRepository';
import { Button } from '../../../components/ui/Button';
import { LoadingSpinner } from '../../../components/feedback/Loading';
import toast from 'react-hot-toast';

interface SourceControlPanelProps {
  sessionId: string;
}

export const SourceControlPanel: React.FC<SourceControlPanelProps> = ({ sessionId }) => {
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [history, setHistory] = useState<GitCommitType[]>([]);
  const [loading, setLoading] = useState(true);
  const [commitMessage, setCommitMessage] = useState('');
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);

  const fetchGitData = async () => {
    try {
      setLoading(true);
      const stat = await gitRepository.getStatus(sessionId);
      setStatus(stat);
      if (stat.is_repo) {
        const hist = await gitRepository.getHistory(sessionId);
        setHistory(hist);
      }
    } catch (err: any) {
      toast.error('Failed to fetch Git status: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGitData();
  }, [sessionId]);

  const handleInit = async () => {
    const toastId = toast.loading('Initializing Git repository...');
    try {
      await gitRepository.initRepo(sessionId);
      toast.success('Repository initialized', { id: toastId });
      fetchGitData();
    } catch (err: any) {
      toast.error('Failed to initialize repo: ' + err.message, { id: toastId });
    }
  };

  const handleCommit = async () => {
    if (!commitMessage.trim()) {
      toast.error('Commit message cannot be empty');
      return;
    }
    
    setIsCommitting(true);
    const toastId = toast.loading('Committing changes...');
    try {
      await gitRepository.commit(sessionId, commitMessage);
      toast.success('Committed successfully', { id: toastId });
      setCommitMessage('');
      fetchGitData();
    } catch (err: any) {
      toast.error('Failed to commit: ' + err.message, { id: toastId });
    } finally {
      setIsCommitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0' }}>
        <LoadingSpinner />
      </div>
    );
  }

  if (!status?.is_repo) {
    return (
      <div className="nx-empty-state" style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <GitBranch size={48} className="text-secondary opacity-30 nx-mb-2" />
        <span className="text-secondary text-sm">No source control repository found.</span>
        <Button variant="primary" size="sm" onClick={handleInit}>
          Initialize Repository
        </Button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      
      {/* COMMIT AREA */}
      <div style={{ padding: '12px', borderBottom: '1px solid var(--border-color)' }}>
        <textarea
          value={commitMessage}
          onChange={(e) => setCommitMessage(e.target.value)}
          placeholder="Message (Enter to commit)"
          rows={3}
          style={{ 
            width: '100%', 
            backgroundColor: 'var(--bg-primary)', 
            border: '1px solid var(--border-color)', 
            borderRadius: '4px',
            color: 'var(--text-primary)',
            padding: '8px',
            fontSize: '12px',
            resize: 'vertical',
            marginBottom: '8px'
          }}
        />
        <Button 
          variant="primary" 
          size="sm" 
          style={{ width: '100%' }} 
          disabled={!commitMessage.trim() || isCommitting || status.files.length === 0}
          onClick={handleCommit}
        >
          <Check size={14} className="nx-mr-2" /> Commit
        </Button>
      </div>

      {/* STATUS LIST */}
      <div style={{ flex: 1, padding: '12px 0' }}>
        <div style={{ padding: '0 12px 8px', fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Changes ({status.files.length})
        </div>
        {status.files.length === 0 ? (
          <div style={{ padding: '12px', fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic', textAlign: 'center' }}>
            No changes to commit.
          </div>
        ) : (
          status.files.map((file, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 12px', fontSize: '12px' }} className="hover:bg-gray-800">
              <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {file.path}
              </span>
              <span style={{ 
                color: file.status.includes('M') ? 'var(--warning)' : file.status.includes('D') ? 'var(--danger)' : 'var(--success)',
                fontWeight: 600,
                fontSize: '11px'
              }}>
                {file.status.trim()}
              </span>
            </div>
          ))
        )}
      </div>

      {/* HISTORY PANEL */}
      <div style={{ borderTop: '1px solid var(--border-color)' }}>
        <div 
          onClick={() => setHistoryExpanded(!historyExpanded)}
          style={{ display: 'flex', alignItems: 'center', padding: '8px 12px', cursor: 'pointer', backgroundColor: 'var(--bg-secondary)', userSelect: 'none' }}
        >
          {historyExpanded ? <ChevronDown size={14} className="nx-mr-2" /> : <ChevronRight size={14} className="nx-mr-2" />}
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            History ({history.length})
          </span>
        </div>
        
        {historyExpanded && (
          <div style={{ padding: '8px 0', maxHeight: '300px', overflowY: 'auto' }}>
            {history.length === 0 ? (
              <div style={{ padding: '12px', fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic', textAlign: 'center' }}>
                No commits yet.
              </div>
            ) : (
              history.map((commit, idx) => (
                <div key={idx} style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {commit.message}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                      {commit.author}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                      {commit.hash.substring(0, 7)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

    </div>
  );
};
