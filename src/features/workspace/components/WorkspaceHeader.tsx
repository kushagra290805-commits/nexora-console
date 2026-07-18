import React from 'react';
import { Play, Save, Share2 } from 'lucide-react';
import { useWorkspaceStore } from '../../../stores/workspaceStore';
import { hasCapability } from '../../../constants/capabilities';

export const WorkspaceHeader: React.FC = () => {
  const { state } = useWorkspaceStore();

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
          <button className="flex items-center gap-2 px-3 py-1.5 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-sm transition-colors">
            <Share2 size={16} />
            Share
          </button>
        )}
        {hasCapability('preview') && (
          <button className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm transition-colors" onClick={() => {
            import('../../../commands/builderCommands').then(({ builderCommands }) => {
              builderCommands.generateProject();
              alert('Project Generated! Check console for output.');
            });
          }}>
            <Play size={16} />
            Generate
          </button>
        )}
      </div>
    </header>
  );
};
