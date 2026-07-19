import React from 'react';
import { Play, Save, Share2, Square, RefreshCw } from 'lucide-react';
import { useWorkspaceStore } from '../../../stores/workspaceStore';
import { usePreviewStore } from '../../../stores/previewStore';
import { hasCapability } from '../../../constants/capabilities';
import { previewCommands } from '../../../commands/previewCommands';

export const WorkspaceHeader: React.FC = () => {
  const { state } = useWorkspaceStore();
  const previewStatus = usePreviewStore(s => s.status);

  const isPreviewing = previewStatus === 'Running' || previewStatus === 'Starting' || previewStatus === 'Refreshing';

  return (
    <header >
      <div >
        <span >Project: {state?.config?.projectId || 'Unknown'}</span>
        <span >/</span>
        <span >Session: {state?.config?.sessionId || 'Unknown'}</span>
        {state?.runtime?.hasUnsavedChanges && (
          <span >
            <Save size={14} /> Unsaved
          </span>
        )}
      </div>

      <div >
        <div >
          <span ></span>
          <span >{state?.status || 'connecting...'}</span>
        </div>
        
        {hasCapability('preview') && (
          <button >
            <Share2 size={16} />
            Share
          </button>
        )}
        
        {hasCapability('preview') && isPreviewing && (
          <>
            <button  onClick={() => previewCommands.refreshPreview()}>
              <RefreshCw size={16} className={previewStatus === 'Refreshing' ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button  onClick={() => previewCommands.stopPreview()}>
              <Square size={16} />
              Stop
            </button>
          </>
        )}

        {hasCapability('preview') && !isPreviewing && (
          <button  onClick={() => previewCommands.startPreview()}>
            <Play size={16} />
            Preview
          </button>
        )}
      </div>
    </header>
  );
};
