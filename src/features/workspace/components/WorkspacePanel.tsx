import React from 'react';
import { PanelHeader } from './PanelHeader';
import type { WorkspacePanelDefinition } from '../../../constants/workspacePanels';

interface WorkspacePanelProps {
  definition: WorkspacePanelDefinition;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onClose?: () => void;
  children: React.ReactNode;
}

export const WorkspacePanel: React.FC<WorkspacePanelProps> = ({
  definition,
  isExpanded,
  onToggleExpand,
  onClose,
  children,
}) => {
  return (
    <div className={`flex flex-col border-r border-border-default bg-primary overflow-hidden ${isExpanded ? 'w-64' : 'w-0 border-r-0'}`}>
      <div className="w-64 flex flex-col h-full">
        <PanelHeader 
          title={definition.title}
          icon={definition.icon}
          isExpanded={isExpanded}
          onToggleExpand={onToggleExpand}
          onClose={onClose}
        />
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};
