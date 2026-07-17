import React from 'react';
import { Play, Archive, Trash2, Edit2, RotateCcw } from 'lucide-react';
import type { Session } from '../../../types/session';
import { StatusBadge } from '../../../components/feedback/StatusBadge';
import { workspaceCommands } from '../../../commands/workspaceCommands';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';

interface SessionCardProps {
  session: Session;
  onRename?: (id: string) => void;
  onArchive?: (id: string) => void;
  onDelete?: (id: string) => void;
  onRestore?: (id: string) => void;
}

export const SessionCard: React.FC<SessionCardProps> = ({ session, onRename, onArchive, onDelete, onRestore }) => {
  const navigate = useNavigate();

  const handleOpenWorkspace = () => {
    workspaceCommands.openWorkspace(session.id, session.projectId);
    navigate(ROUTES.PRIVATE.WORKSPACE);
  };

  return (
    <div className="bg-secondary border border-border-default rounded-lg p-5 hover:border-brand-primary transition-colors flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-text-primary font-medium text-lg">{session.name}</h3>
          <p className="text-text-secondary text-sm mt-1">Project ID: {session.projectId}</p>
        </div>
        <StatusBadge status={session.status} />
      </div>

      <div className="text-sm text-text-secondary grid grid-cols-2 gap-2">
        <div>Created: {new Date(session.createdAt).toLocaleDateString()}</div>
        <div>Env: {session.environment}</div>
        <div className="col-span-2">Last Opened: {session.lastOpened ? new Date(session.lastOpened).toLocaleString() : 'Never'}</div>
      </div>

      <div className="flex items-center gap-2 mt-2 pt-4 border-t border-border-default">
        {session.status !== 'archived' && (
          <button
            onClick={handleOpenWorkspace}
            className="flex-1 bg-brand-primary text-white py-2 rounded hover:bg-brand-secondary transition-colors flex items-center justify-center gap-2 text-sm font-medium"
          >
            <Play size={16} /> Open Workspace
          </button>
        )}
        {session.status === 'archived' && onRestore && (
          <button
            onClick={() => onRestore(session.id)}
            className="flex-1 bg-tertiary text-text-primary py-2 rounded hover:bg-border-default transition-colors flex items-center justify-center gap-2 text-sm font-medium"
          >
            <RotateCcw size={16} /> Restore
          </button>
        )}
        
        {onRename && (
          <button 
            onClick={() => onRename(session.id)}
            className="p-2 text-text-secondary hover:text-brand-primary hover:bg-brand-primary/10 rounded transition-colors"
            title="Rename"
          >
            <Edit2 size={16} />
          </button>
        )}
        {session.status !== 'archived' && onArchive && (
          <button 
            onClick={() => onArchive(session.id)}
            className="p-2 text-text-secondary hover:text-yellow-500 hover:bg-yellow-500/10 rounded transition-colors"
            title="Archive"
          >
            <Archive size={16} />
          </button>
        )}
        {onDelete && (
          <button 
            onClick={() => onDelete(session.id)}
            className="p-2 text-text-secondary hover:text-red-500 hover:bg-red-500/10 rounded transition-colors"
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
};
