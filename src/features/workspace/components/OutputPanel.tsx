import React from 'react';

export const OutputPanel: React.FC = () => {
  return (
    <div className="p-4 font-mono text-xs text-text-secondary bg-primary h-full">
      <div className="mb-1 text-text-disabled">[SYSTEM] Workspace starting...</div>
      <div className="mb-1 text-text-disabled">[SYSTEM] Container ready.</div>
      <div className="mb-1 text-brand-primary">[INFO] Awaiting language server initialization...</div>
    </div>
  );
};
