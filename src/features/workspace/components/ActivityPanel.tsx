import React from 'react';

export const ActivityPanel: React.FC = () => {
  return (
    <div className="p-4 flex flex-col gap-4">
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <span className="w-2 h-2 rounded-full bg-brand-primary"></span>
        <span>Initializing Workspace Environment...</span>
      </div>
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <span className="w-2 h-2 rounded-full bg-border-default"></span>
        <span>Syncing project files... (placeholder)</span>
      </div>
    </div>
  );
};
