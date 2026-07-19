import React from 'react';
import { useWorkspaceStore } from '../../../stores/workspaceStore';
import { workspaceCommands } from '../../../commands/workspaceCommands';
import { WORKSPACE_PANELS } from '../../../constants/workspacePanels';
import { hasCapability } from '../../../constants/capabilities';

export const WorkspaceSidebar: React.FC = () => {
  const { state } = useWorkspaceStore();
  const activePanelId = state?.runtime?.activePanelId;

  const leftPanels = Object.values(WORKSPACE_PANELS).filter(p => p.defaultPosition === 'left');

  return (
    <div >
      {leftPanels.map((panel) => {
        // Hide panels we don't have capability for
        if (panel.id === 'git' && !hasCapability('git')) return null;
        if (panel.id === 'debugger' && !hasCapability('ide')) return null;

        const isActive = activePanelId === panel.id;
        const Icon = panel.icon;

        return (
          <button
            key={panel.id}
            onClick={() => workspaceCommands.setActivePanel(isActive ? '' : panel.id)}
            
            title={panel.title}
          >
            <Icon size={20} />
          </button>
        );
      })}
    </div>
  );
};
