import React from 'react';
import { Code2 } from 'lucide-react';
import { EmptyState } from '../../../components/feedback/EmptyState';

export const EmptyWorkspace: React.FC = () => {
  return (
    <div className="flex-1 flex items-center justify-center bg-primary">
      <EmptyState
        icon={Code2}
        title="No Active Workspace"
        description="Select a project or session to launch the Builder Workspace."
      />
    </div>
  );
};
