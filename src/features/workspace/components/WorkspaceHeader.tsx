import React from 'react';
import { Play, Loader2, Save } from 'lucide-react';
import { useWorkspaceStore } from '../../../stores/workspaceStore';
import { workspaceCommands } from '../../../commands/workspaceCommands';
import { hasCapability } from '../../../constants/capabilities';

export const WorkspaceHeader: React.FC = () => {
  const { state, activeWorkspaceId } = useWorkspaceStore();

  const handleLaunchPreview = () => {
    if (activeWorkspaceId) workspaceCommands.launchPreview();
  };

  const isBuilding = state?.runtime?.preview?.status === 'building';

  return (
    <header className="h-12 border-b border-border-default bg-secondary flex items-center justify-between px-4">
      <div className="flex items-center gap-4 text-sm">
        <span className="text-text-secondary font-medium">Project: {state?.config?.projectId || 'Unknown'}</span>
        <span className="text-border-default">/</span>
        <span className="text-text-primary">Session: {state?.config?.sessionId || 'Unknown'}</span>
        {state?.runtime?.hasUnsavedChanges && (
          <span className="flex items-center gap-1 text-yellow-500 text-xs ml-2">
            <Save size={14} /> Unsaved
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 mr-4">
          <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
          <span className="text-xs text-text-secondary capitalize">{state?.status || 'connecting...'}</span>
        </div>
        
        {hasCapability('preview') && (
          <button
            onClick={handleLaunchPreview}
            disabled={isBuilding}
            className="flex items-center gap-2 px-3 py-1.5 bg-brand-primary text-white rounded hover:bg-brand-secondary disabled:opacity-50 text-sm transition-colors"
          >
            {isBuilding ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            Preview
          </button>
        )}
      </div>
    </header>
  );
};
