import React, { useEffect } from 'react';
import { WorkspaceHeader } from './components/WorkspaceHeader';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { WorkspaceTabs } from './components/WorkspaceTabs';
import { WorkspacePanel } from './components/WorkspacePanel';
import { ActivityPanel } from './components/ActivityPanel';
import { OutputPanel } from './components/OutputPanel';
import { EmptyWorkspace } from './components/EmptyWorkspace';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { workspaceCommands } from '../../commands/workspaceCommands';
import { WORKSPACE_PANELS } from '../../constants/workspacePanels';
import { eventBus } from '../../events/eventBus';
import { WORKSPACE_EVENTS } from '../../events/workspaceEvents';

export const WorkspaceView: React.FC = () => {
  const { state, activeWorkspaceId } = useWorkspaceStore();
  
  useEffect(() => {
    // Example event listener for sync
    const unsubscribe = eventBus.on(WORKSPACE_EVENTS.WORKSPACE_SYNCHRONIZED, () => {
      console.info('Workspace synchronized'); // placeholder
    });
    return unsubscribe;
  }, []);

  if (!activeWorkspaceId || !state) {
    return (
      <div className="flex flex-col h-screen bg-primary">
        <EmptyWorkspace />
      </div>
    );
  }

  const activePanelId = state.runtime?.activePanelId;
  const activePanelDef = activePanelId ? Object.values(WORKSPACE_PANELS).find(p => p.id === activePanelId) : null;

  return (
    <div className="flex flex-col h-screen bg-primary text-text-primary overflow-hidden">
      <WorkspaceHeader />
      
      <div className="flex flex-1 overflow-hidden">
        <WorkspaceSidebar />
        
        {/* Dynamic Left Panel */}
        {activePanelDef && activePanelDef.defaultPosition === 'left' && (
          <WorkspacePanel 
            definition={activePanelDef}
            isExpanded={true}
            onToggleExpand={() => workspaceCommands.setActivePanel('')}
            onClose={() => workspaceCommands.setActivePanel('')}
          >
            {activePanelId === 'explorer' && <div className="p-4 text-sm text-text-secondary">Project Explorer Placeholder</div>}
          </WorkspacePanel>
        )}
        
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-primary">
          <WorkspaceTabs />
          <div className="flex-1 flex items-center justify-center text-text-secondary bg-primary">
            No active file (Editor placeholder)
          </div>
          
          {/* Bottom Panels (Output/Activity) */}
          <div className="h-48 border-t border-border-default flex">
             <div className="w-1/2 border-r border-border-default h-full">
                <WorkspacePanel 
                  definition={WORKSPACE_PANELS.ACTIVITY}
                  isExpanded={true}
                  onToggleExpand={() => {}}
                >
                  <ActivityPanel />
                </WorkspacePanel>
             </div>
             <div className="w-1/2 h-full">
                <WorkspacePanel 
                  definition={WORKSPACE_PANELS.OUTPUT}
                  isExpanded={true}
                  onToggleExpand={() => {}}
                >
                  <OutputPanel />
                </WorkspacePanel>
             </div>
          </div>
        </div>
        
        {/* Dynamic Right Panel */}
        {activePanelDef && activePanelDef.defaultPosition === 'right' && (
          <WorkspacePanel 
            definition={activePanelDef}
            isExpanded={true}
            onToggleExpand={() => workspaceCommands.setActivePanel('')}
            onClose={() => workspaceCommands.setActivePanel('')}
          >
            {activePanelId === 'properties' && <div className="p-4 text-sm text-text-secondary">Properties Placeholder</div>}
          </WorkspacePanel>
        )}
      </div>
    </div>
  );
};
