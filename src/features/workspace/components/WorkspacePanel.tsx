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
    <div >
      <div >
        <PanelHeader 
          title={definition.title}
          icon={definition.icon}
          isExpanded={isExpanded}
          onToggleExpand={onToggleExpand}
          onClose={onClose}
        />
        <div >
          {children}
        </div>
      </div>
    </div>
  );
};
